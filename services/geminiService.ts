import { GoogleGenAI, Modality, GenerateContentResponse } from "@google/genai";

const fidelityInstruction = "CRITICAL: You must maintain 100% fidelity to the shoe design shown in the reference image. Do not change the colors, materials, logos, or structural details. Do not add laces, straps, or any other features if they are not present in the original image. The output must look like a real photograph of the exact same shoe.";

/**
 * OPTIMIZATION: Resizes an image file or blob to a maximum dimension to reduce input token cost.
 */
export function resizeImage(fileOrBlob: File | Blob, maxDimension: number = 768): Promise<{ base64: string, mimeType: string, previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      if (!event.target?.result) {
        return reject(new Error("FileReader failed to load the image."));
      }
      const img = new Image();
      img.onload = () => {
        const { width, height } = img;
        let newWidth = width;
        let newHeight = height;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            newWidth = maxDimension;
            newHeight = (height * maxDimension) / width;
          } else {
            newHeight = maxDimension;
            newWidth = (width * maxDimension) / height;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = newWidth;
        canvas.height = newHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return reject(new Error("Could not create canvas context for resizing."));
        }
        ctx.drawImage(img, 0, 0, newWidth, newHeight);

        const mimeType = fileOrBlob.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(mimeType, 0.9);
        const base64Data = dataUrl.split(',')[1];
        
        resolve({ base64: base64Data, mimeType, previewUrl: dataUrl });
      };
      img.onerror = () => reject(new Error("Could not load image for resizing."));
      img.src = event.target.result as string;
    };
    reader.onerror = () => reject(new Error("Failed to read the file."));
    reader.readAsDataURL(fileOrBlob);
  });
}

/**
 * Re-compresses an image from a data URL to a specified quality.
 */
function recompressImage(dataUrl: string, targetMimeType: 'image/jpeg' | 'image/png' | 'image/webp', quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return reject(new Error("Could not create canvas context for re-compressing."));
      }
      ctx.drawImage(img, 0, 0);
      
      const compressedDataUrl = canvas.toDataURL(targetMimeType, quality);
      resolve(compressedDataUrl);
    };
    img.onerror = () => reject(new Error("Could not load image for re-compressing."));
    img.src = dataUrl;
  });
}

interface GenerateImagesParams {
  shoeImages: { base64: string; mimeType: string }[];
  feetDescription: string;
  pantsDescription: string;
  poseDescription: string;
  qualityDescription: string;
  hasTattoo: boolean;
  skinColorDescription: string;
  lightingDescription: string;
  backgroundDescription: string;
  socksDescription: string;
  socksColorDescription: string;
  additionalPrompt: string;
  customPrompt?: string;
  compressionQuality: number;
  generate360View: boolean;
  generateTopBottomView: boolean;
}

/**
 * Processes the output image: resizes to exact dimensions and compresses to stay under a size limit.
 */
async function processOutputImage(dataUrl: string, targetWidth: number, targetHeight: number, maxSizeKB: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return reject(new Error("Could not create canvas context for processing."));
      }
      
      // Draw image resized to exact target dimensions
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      
      const maxSizeBytes = maxSizeKB * 1024;
      let quality = 0.92;
      let processedDataUrl = canvas.toDataURL('image/jpeg', quality);
      
      // Function to estimate binary size from base64 string
      const getByteSize = (base64String: string) => {
        const stringLength = base64String.length - base64String.indexOf(',') - 1;
        return Math.ceil(stringLength * 0.75);
      };

      // Iteratively reduce quality if the image is too large
      while (getByteSize(processedDataUrl) > maxSizeBytes && quality > 0.1) {
        quality -= 0.05;
        processedDataUrl = canvas.toDataURL('image/jpeg', quality);
      }
      
      resolve(processedDataUrl);
    };
    img.onerror = () => reject(new Error("Could not load image for processing."));
    img.src = dataUrl;
  });
}

async function generateSingleImage(
  ai: GoogleGenAI,
  prompt: string,
  images: { base64: string; mimeType: string }[],
  compressionQuality: number
): Promise<string> {
  const imageParts = images.map(image => ({
    inlineData: {
      data: image.base64,
      mimeType: image.mimeType,
    },
  }));

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-3.1-flash-image-preview',
      contents: {
        parts: [
          ...imageParts,
          { text: prompt },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
        imageConfig: {
          aspectRatio: "4:5",
          imageSize: "1K"
        }
      },
    });

    if (!response.candidates || response.candidates.length === 0) {
      if (response.promptFeedback?.blockReason) {
        throw new Error(`Request blocked due to ${response.promptFeedback.blockReason}. Please try a different image or prompt.`);
      }
      throw new Error("The model did not return any content. The request may have been blocked for an unspecified reason.");
    }
    
    const candidate = response.candidates[0];

    if (candidate.content?.parts) {
      for (const part of candidate.content.parts) {
        if (part.inlineData?.data) {
          const base64ImageBytes: string = part.inlineData.data;
          const mimeType: string = part.inlineData.mimeType;
          const dataUrl = `data:${mimeType};base64,${base64ImageBytes}`;

          // Apply the requested resizing and size limit (650x867, 150KB)
          return processOutputImage(dataUrl, 650, 867, 150);
        }
      }
    }

    const textResponse = response.text?.trim();
    if (textResponse) {
      throw new Error(`Model returned text instead of an image: "${textResponse}"`);
    }

    if (candidate.finishReason && candidate.finishReason !== 'STOP') {
        throw new Error(`Image generation failed with reason: ${candidate.finishReason}.`);
    }

    throw new Error("No image was generated. The model's response was empty.");

  } catch (error: any) {
    console.error("Error during single image generation:", error);
    
    // Handle quota errors specifically
    if (error?.message?.includes('RESOURCE_EXHAUSTED') || error?.status === 'RESOURCE_EXHAUSTED' || error?.code === 429) {
      throw new Error("QUOTA_EXHAUSTED: You have exceeded your API quota. Please select a paid API key to continue.");
    }

    if (error instanceof Error) {
      throw error;
    }
    throw new Error("An unexpected error occurred during single image generation.");
  }
}

export async function generateImages(params: GenerateImagesParams): Promise<string[]> {
  // Instantiate GoogleGenAI here to use the latest process.env.API_KEY
  const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("API_KEY_MISSING: No API key found. Please select an API key.");
  }
  const ai = new GoogleGenAI({ apiKey });

  const {
    shoeImages,
    feetDescription,
    pantsDescription,
    poseDescription,
    qualityDescription,
    hasTattoo,
    skinColorDescription,
    lightingDescription,
    backgroundDescription,
    socksDescription,
    socksColorDescription,
    additionalPrompt,
    customPrompt,
    compressionQuality,
    generate360View,
    generateTopBottomView
  } = params;
  
  const generationPromises: Promise<string>[] = [];

  // 1. Prepare and add the Try-On Image Generation Promise
  let tryOnPrompt: string;
  if (customPrompt && customPrompt.trim() !== '') {
    tryOnPrompt = customPrompt.trim();
  } else {
    const tattooPrompt = hasTattoo ? "A small, simple tattoo is visible on the ankle." : "No ankle tattoo.";
    const socksPrompt = socksDescription === 'no socks' ? 'No socks.' : `Wearing plain ${socksColorDescription} ${socksDescription}.`;
    const additionalDetailsPrompt = additionalPrompt?.trim() ? `- User-Specified Details: ${additionalPrompt.trim()}` : '';

    tryOnPrompt = `
${fidelityInstruction}
Photo-realistic professional e-commerce product photo. Superimpose the shoe from the reference image onto a model's foot. Focus on the shoes and their high quality.

- **Fidelity**: The shoe in the generated image must be an exact copy of the shoe in the reference image. Maintain all textures, stitching, logos, and color gradients perfectly.
- **Output Specifications**: The final image must be a portrait image (4:5 aspect ratio), at least 1024x1280px, suitable for a professional online store. The shoe must be in extreme close-up and sharp focus, with high-quality materials and textures visible.
- **Quality**: ${qualityDescription}
- **Model**: ${feetDescription}, ${skinColorDescription}. The model is ${pantsDescription}.
- **Pose**: ${poseDescription}.
- **Socks**: ${socksPrompt}
- **Tattoo**: ${tattooPrompt}
- **Scene**: The background is ${backgroundDescription} with ${lightingDescription} and high contrast.
${additionalDetailsPrompt}

The final image must be commercially safe and SFW. Optimized for Online store for shoes.
    `.trim();
  }
  generationPromises.push(generateSingleImage(ai, tryOnPrompt, shoeImages, compressionQuality));


  const baseProductPhotoPrompt = `
${fidelityInstruction}
Create a professional, photo-realistic e-commerce product photograph of the shoe from the provided image. This is a standard product photography angle for an online store.

- **View**: This image must show **{VIEW_PLACEHOLDER}** of the shoe.
- **Fidelity**: The shoe must be identical to the reference image. Do not hallucinate new features or change the silhouette.
- **Output Specifications**: The final image must be a portrait image (4:5 aspect ratio), at least 1024x1280px, perfect for a high-end online store.
- **Integration**: Seamlessly place the shoe into the scene, generating realistic shadows and reflections that match the environment. The shoe should be the hero of the image, in sharp focus.
- **Style Consistency**: Maintain a consistent style across all generated images.
- **Quality**: ${qualityDescription}
- **Scene**: The background is ${backgroundDescription}.
- **Lighting**: The lighting should be ${lightingDescription}.
${additionalPrompt?.trim() ? `- Additional Details: ${additionalPrompt.trim()}` : ''}

Do not show any person, feet, or body parts. This is a product-only shot. The final image must be commercially safe and SFW.
    `.trim();

  // 2. If requested, prepare and add 360 View Generation Promises
  if (generate360View && shoeImages.length > 0) {
    const primaryShoeImage = shoeImages[0]; // Use the main image for consistency

    let productShotViews = [
        'a direct side profile (lateral) view showing the outer side of the shoe, facing to the right',
        'a direct medial side profile view showing the inner side of the shoe, facing to the left (horizontally flipped orientation compared to the lateral view)',
        'a direct front view (straight on) focusing on the toe box',
        'a direct back view (heel) focusing on the heel counter and pull tab',
        'a 45-degree front three-quarter perspective view from the lateral side',
        'a 45-degree back three-quarter perspective view from the lateral side',
        'a macro close-up detail shot focusing on the material texture, stitching, and logo',
        'a professional pair shot showing both the left and right shoes arranged together in a stylish, balanced composition',
        'a dynamic floating "hero" shot: the shoe is suspended in mid-air at a slight angle with dramatic, high-contrast studio lighting and soft shadows',
        'a monumental "hero" shot from a very low angle (worm\'s eye view), making the shoe look powerful and iconic, with intense rim lighting and a clean, high-end studio background'
    ];

    productShotViews.forEach(view => {
        const specificPrompt = baseProductPhotoPrompt.replace('{VIEW_PLACEHOLDER}', view);
        generationPromises.push(generateSingleImage(ai, specificPrompt, [primaryShoeImage], compressionQuality));
    });
  }

  // 3. If requested, add Top & Bottom View Generation Promises
  if (generateTopBottomView && shoeImages.length > 0) {
    const primaryShoeImage = shoeImages[0];
    const topBottomViews = [
      'a direct top-down view of the shoe, showing the insole and interior. Do not add laces if they are not present in the reference image.',
      'a direct bottom view of the shoe\'s sole, showing the tread pattern'
    ];

    topBottomViews.forEach(view => {
      const specificPrompt = baseProductPhotoPrompt.replace('{VIEW_PLACEHOLDER}', view);
      generationPromises.push(generateSingleImage(ai, specificPrompt, [primaryShoeImage], compressionQuality));
    });
  }

  try {
    const allGeneratedImages = await Promise.all(generationPromises);
    return allGeneratedImages;
  } catch (error: any) {
    console.error("Error generating image batch:", error);
    
    if (error?.message?.includes('RESOURCE_EXHAUSTED') || error?.status === 'RESOURCE_EXHAUSTED' || error?.code === 429) {
      throw new Error("QUOTA_EXHAUSTED: You have exceeded your API quota. Please select a paid API key to continue.");
    }

    if (error instanceof Error) {
        throw new Error(`One or more image generations failed: ${error.message}`);
    }
    throw new Error("An unexpected error occurred during batch image generation.");
  }
}
