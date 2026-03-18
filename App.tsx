import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { ImageManager } from './components/ImageManager';
import { FeetSelector } from './components/FeetSelector';
import { ResultDisplay } from './components/ResultDisplay';
import { FEET_OPTIONS, PANTS_OPTIONS, SKIN_COLOR_OPTIONS, POSE_OPTIONS, LIGHTING_OPTIONS, BACKGROUND_OPTIONS, SOCKS_OPTIONS, SOCKS_COLOR_OPTIONS, QUALITY_OPTIONS, COMPRESSION_OPTIONS } from './constants';
import { generateImages, resizeImage } from './services/geminiService';
import type { FeetOption, PantsOption, SkinColorOption, PoseOption, LightingOption, BackgroundOption, SocksOption, SocksColorOption, QualityOption, CompressionOption } from './types';

const SETTINGS_STORAGE_KEY = 'aiTryOnSettings';

/**
 * A helper function that wraps the native `fetch` API with a configurable timeout.
 * @param resource The resource to fetch.
 * @param options Fetch options, including an optional `timeout` in milliseconds.
 * @returns A promise that resolves with the Response object.
 */
async function fetchWithTimeout(resource: RequestInfo, options: RequestInit & { timeout?: number } = {}): Promise<Response> {
  const { timeout = 30000 } = options; // Default 30-second timeout

  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);

  const response = await fetch(resource, {
    ...options,
    signal: controller.signal  
  });

  clearTimeout(id);
  return response;
}


function App() {
  // State for user selections
  const [shoeImages, setShoeImages] = useState<{ base64: string; mimeType: string }[] | null>(null);
  const [shoeImagePreviews, setShoeImagePreviews] = useState<string[] | null>(null);
  const [selectedShoeIndex, setSelectedShoeIndex] = useState(0);
  const [originalMainImageUrl, setOriginalMainImageUrl] = useState<string | null>(null);
  const [selectedFeet, setSelectedFeet] = useState<FeetOption>(FEET_OPTIONS[0]);
  const [selectedPants, setSelectedPants] = useState<PantsOption>(PANTS_OPTIONS[0]);
  const [selectedSocks, setSelectedSocks] = useState<SocksOption>(SOCKS_OPTIONS[0]);
  const [selectedSocksColor, setSelectedSocksColor] = useState<SocksColorOption>(SOCKS_COLOR_OPTIONS[0]);
  const [selectedSkinColor, setSelectedSkinColor] = useState<SkinColorOption>(SKIN_COLOR_OPTIONS[0]);
  const [selectedLighting, setSelectedLighting] = useState<LightingOption>(LIGHTING_OPTIONS[0]);
  const [selectedBackground, setSelectedBackground] = useState<BackgroundOption>(BACKGROUND_OPTIONS[0]);
  const [selectedPose, setSelectedPose] = useState<PoseOption>(POSE_OPTIONS[0]);
  const [selectedQuality, setSelectedQuality] = useState<QualityOption>(QUALITY_OPTIONS[0]);
  const [selectedCompression, setSelectedCompression] = useState<CompressionOption>(COMPRESSION_OPTIONS[1]);
  const [hasTattoo, setHasTattoo] = useState(false);
  const [additionalPrompt, setAdditionalPrompt] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [generate360View, setGenerate360View] = useState(false);
  const [generateTopBottomView, setGenerateTopBottomView] = useState(false);

  // State for API interaction
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedImages, setGeneratedImages] = useState<string[] | null>(null);
  const [generationCost, setGenerationCost] = useState(0);
  const [hasApiKey, setHasApiKey] = useState<boolean>(true);

  // Check if API key is selected on mount
  useEffect(() => {
    const checkApiKey = async () => {
      if (window.aistudio?.hasSelectedApiKey) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        setHasApiKey(hasKey);
      }
    };
    checkApiKey();
  }, []);

  const handleOpenKeySelection = async () => {
    if (window.aistudio?.openSelectKey) {
      await window.aistudio.openSelectKey();
      setHasApiKey(true); // Assume success as per guidelines
    }
  };
  
  // Effect to load settings from localStorage on initial render
  useEffect(() => {
    try {
      const savedSettingsRaw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (savedSettingsRaw) {
        const savedSettings = JSON.parse(savedSettingsRaw);
        
        // Helper to find an option by ID or fallback to the first option
        const findOptionById = (options: any[], id: string | undefined) => {
          if (id === undefined) return options[0];
          return options.find(o => o.id === id) || options[0];
        };

        // Restore all settings
        setSelectedFeet(findOptionById(FEET_OPTIONS, savedSettings.selectedFeetId));
        setSelectedPants(findOptionById(PANTS_OPTIONS, savedSettings.selectedPantsId));
        setSelectedSocks(findOptionById(SOCKS_OPTIONS, savedSettings.selectedSocksId));
        setSelectedSocksColor(findOptionById(SOCKS_COLOR_OPTIONS, savedSettings.selectedSocksColorId));
        setSelectedSkinColor(findOptionById(SKIN_COLOR_OPTIONS, savedSettings.selectedSkinColorId));
        setSelectedLighting(findOptionById(LIGHTING_OPTIONS, savedSettings.selectedLightingId));
        setSelectedBackground(findOptionById(BACKGROUND_OPTIONS, savedSettings.selectedBackgroundId));
        setSelectedPose(findOptionById(POSE_OPTIONS, savedSettings.selectedPoseId));
        setSelectedQuality(findOptionById(QUALITY_OPTIONS, savedSettings.selectedQualityId));
        setSelectedCompression(findOptionById(COMPRESSION_OPTIONS, savedSettings.selectedCompressionId));
        if (typeof savedSettings.hasTattoo === 'boolean') setHasTattoo(savedSettings.hasTattoo);
        if (typeof savedSettings.additionalPrompt === 'string') setAdditionalPrompt(savedSettings.additionalPrompt);
        if (typeof savedSettings.customPrompt === 'string') setCustomPrompt(savedSettings.customPrompt);
        if (typeof savedSettings.generate360View === 'boolean') setGenerate360View(savedSettings.generate360View);
        if (typeof savedSettings.generateTopBottomView === 'boolean') setGenerateTopBottomView(savedSettings.generateTopBottomView);
      }
    } catch (err) {
      console.error("Failed to load settings from localStorage:", err);
    }
  }, []); // Empty dependency array ensures this runs only once on mount

  // Effect to save settings to localStorage whenever they change
  useEffect(() => {
    try {
      const settingsToSave = {
        selectedFeetId: selectedFeet.id,
        selectedPantsId: selectedPants.id,
        selectedSocksId: selectedSocks.id,
        selectedSocksColorId: selectedSocksColor.id,
        selectedSkinColorId: selectedSkinColor.id,
        selectedLightingId: selectedLighting.id,
        selectedBackgroundId: selectedBackground.id,
        selectedPoseId: selectedPose.id,
        selectedQualityId: selectedQuality.id,
        selectedCompressionId: selectedCompression.id,
        hasTattoo,
        additionalPrompt,
        customPrompt,
        generate360View,
        generateTopBottomView,
      };
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settingsToSave));
    } catch (err) {
      console.error("Failed to save settings to localStorage:", err);
    }
  }, [
    selectedFeet, selectedPants, selectedSocks, selectedSocksColor,
    selectedSkinColor, selectedLighting, selectedBackground, selectedPose,
    selectedQuality, selectedCompression, hasTattoo, additionalPrompt,
    customPrompt, generate360View, generateTopBottomView
  ]);

  // Effect to calculate generation cost based on prompts and images
  useEffect(() => {
    // Pricing based on a hypothetical model that charges for input text, input images, and output images.
    const COST_PER_1000_CHARS_INPUT = 0.000125;
    const COST_PER_IMAGE_INPUT = 0.0025;
    const COST_PER_IMAGE_OUTPUT: { [key: string]: number } = {
      standard: 0.0050, // Standard quality
      high: 0.0075,     // 1.5x standard
      ultra: 0.0100,    // 2.0x standard
    };

    let totalCost = 0;
    const numInputImages = shoeImages?.length || 0;

    // --- 1. Calculate cost for the main "Try-On" image ---
    // Only calculate cost if there's at least one image uploaded
    if (numInputImages > 0) {
      let tryOnPrompt: string;
      if (customPrompt && customPrompt.trim() !== '') {
        tryOnPrompt = customPrompt.trim();
      } else {
        const tattooPrompt = hasTattoo ? "A small, simple tattoo is visible on the ankle." : "No ankle tattoo.";
        const socksPrompt = selectedSocks.id === 'off' ? 'No socks.' : `Wearing plain ${selectedSocksColor.description} ${selectedSocks.description}.`;
        const additionalDetailsPrompt = additionalPrompt?.trim() ? `- User-Specified Details: ${additionalPrompt.trim()}` : '';

        tryOnPrompt = `
Photo-realistic professional e-commerce product photo. Superimpose the shoe from the reference image onto a model's foot. Focus on the shoes and their high quality

- **Output Specifications**: The final image must be a portrait image (4:5 aspect ratio), at least 1024x1280px, suitable for a professional online store. The shoe must be in extreme close-up and sharp focus, with high-quality materials and textures visible.
- **Quality**: ${selectedQuality.description}
- **Model**: ${selectedFeet.description}, ${selectedSkinColor.description}. The model is ${selectedPants.description}.
- **Pose**: ${selectedPose.description}.
- **Socks**: ${socksPrompt}
- **Tattoo**: ${tattooPrompt}
- **Scene**: The background is ${selectedBackground.description} with ${selectedLighting.description} and high contrast.
${additionalDetailsPrompt}

The final image must be commercially safe and SFW. Optimized for Online store for shoes
        `.trim();
      }

      const tryOnInputCost = 
        (tryOnPrompt.length / 1000 * COST_PER_1000_CHARS_INPUT) +
        (numInputImages * COST_PER_IMAGE_INPUT);
      
      const tryOnOutputCost = COST_PER_IMAGE_OUTPUT[selectedQuality.id] || COST_PER_IMAGE_OUTPUT.standard;

      totalCost += tryOnInputCost + tryOnOutputCost;
    }

    const baseProductPhotoPrompt = `
Create a professional, photo-realistic e-commerce product photograph of the shoe from the provided image. The shoe image is a PNG with a transparent background. This is one angle of a 360-degree product view.

- **View**: This image must show **{VIEW_PLACEHOLDER}** of the shoe.
- **Output Specifications**: The final image must be a portrait image (4:5 aspect ratio), at least 1024x1280px, perfect for a high-end online store.
- **Integration**: Seamlessly place the shoe into the scene, generating realistic shadows and reflections that match the environment. The shoe should be the hero of the image, in sharp focus.
- **Style Consistency**: Maintain a consistent style across all generated 360-view images.
- **Quality**: ${selectedQuality.description}
- **Scene**: The background is ${selectedBackground.description}.
- **Lighting**: The lighting should be ${selectedLighting.description}.
${additionalPrompt?.trim() ? `- Additional Details: ${additionalPrompt.trim()}` : ''}

Do not show any person, feet, or body parts. This is a product-only shot. The final image must be commercially safe and SFW.
      `.trim();

    const calculateProductShotCost = (view: string) => {
      const specificPrompt = baseProductPhotoPrompt.replace('{VIEW_PLACEHOLDER}', view);
      const viewInputCost = 
        (specificPrompt.length / 1000 * COST_PER_1000_CHARS_INPUT) +
        (1 * COST_PER_IMAGE_INPUT); // Product shots use only the primary image
      const viewOutputCost = COST_PER_IMAGE_OUTPUT[selectedQuality.id] || COST_PER_IMAGE_OUTPUT.standard;
      return viewInputCost + viewOutputCost;
    };

    // --- 2. Calculate cost for the "360 View" images ---
    if (generate360View && numInputImages > 0) {
      let productShotViews = [
          'lateral side',
          'medial side',
          'front',
          'back',
          'front 3/4',
          'back 3/4',
          'macro',
          'pair',
          'hero',
          'monumental'
      ];
      
      productShotViews.forEach(view => {
          totalCost += calculateProductShotCost(view);
      });
    }

    // --- 3. Calculate cost for "Top & Bottom View" images ---
    if (generateTopBottomView && numInputImages > 0) {
        const topBottomViews = [
            'a direct top-down view of the shoe, showing the insole and interior',
            'a direct bottom view of the shoe\'s sole, showing the tread pattern'
        ];
        topBottomViews.forEach(view => {
            totalCost += calculateProductShotCost(view);
        });
    }

    setGenerationCost(totalCost);
  }, [
    shoeImages, generate360View, generateTopBottomView, selectedQuality, customPrompt, hasTattoo,
    selectedSocks, selectedSocksColor, additionalPrompt, selectedFeet,
    selectedSkinColor, selectedPants, selectedPose, selectedBackground,
    selectedLighting
  ]);

  const handleImagesUpload = useCallback((images: { base64: string, mimeType: string, previewUrl: string }[]) => {
    // A manual upload replaces all OpenCart images
    setShoeImages(images.map(img => ({ base64: img.base64, mimeType: img.mimeType })));
    setShoeImagePreviews(images.map(img => img.previewUrl));
    setSelectedShoeIndex(0);
    setOriginalMainImageUrl(null); // Clear original URL on manual upload
    setGeneratedImages(null);
    setError(null);
  }, []);

  const handleClearImages = useCallback(() => {
    setShoeImages(null);
    setShoeImagePreviews(null);
    setSelectedShoeIndex(0);
    setOriginalMainImageUrl(null);
    setGeneratedImages(null);
    setError(null);
  }, []);
  
  // Effect for OpenCart integration via postMessage
  useEffect(() => {
    const handleOpenCartMessage = async (event: MessageEvent) => {
      // A production app should check event.origin for security
      // if (event.origin !== 'https://your-opencart-domain.com') return;
  
      if (event.data && event.data.type === 'initTryOn' && Array.isArray(event.data.imageUrls) && event.data.imageUrls.length > 0) {
        setLoading(true);
        setError("Loading product images from OpenCart...");
        setShoeImages(null);
        setShoeImagePreviews(null);
        setSelectedShoeIndex(0);
        
        // Store the original main image URL before any cleaning
        setOriginalMainImageUrl(event.data.imageUrls[0]); 
        
        try {
          // Fetch all images provided by OpenCart
          const imagePromises = event.data.imageUrls.map(async (url: string) => {
            const cleanedUrl = url.replace(/-[0-9]+x[0-9]+\.(jpg|jpeg|png|webp)$/i, '.$1');

            const urlObject = new URL(cleanedUrl);
            const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(urlObject.href)}`;
            
            const response = await fetchWithTimeout(proxyUrl, { timeout: 30000 });
            
            if (!response.ok) {
                throw new Error(`Failed to fetch image: ${cleanedUrl}. Status: ${response.status}. This is likely a CORS issue or the proxy could not retrieve the file.`);
            }
            const blob = await response.blob();
            // OPTIMIZATION: Resize the fetched blob to reduce cost before using it.
            return resizeImage(blob);
          });
  
          const imageDataArray = await Promise.all(imagePromises);
          
          if (imageDataArray.length > 0) {
            setShoeImages(imageDataArray.map(d => ({ base64: d.base64, mimeType: d.mimeType })));
            setShoeImagePreviews(imageDataArray.map(d => d.previewUrl));
            setSelectedShoeIndex(0);
          }
          setError(null);
        } catch (err) {
          console.error("Failed to load images from OpenCart:", err);
          let errorMessage = "Could not load product images from OpenCart.";
          if (err instanceof Error) {
            if (err.name === 'AbortError') {
              errorMessage = "Loading a product image timed out after 30 seconds. This can happen with very large images or a slow connection. Please try using a smaller image file.";
            } else if (err.message.includes('Failed to fetch')) {
               errorMessage = "A network error occurred while loading an image. The proxy service may have a file size limit, be temporarily unavailable, or your server may be blocking it. Please try again or use a smaller image.";
            } else {
               errorMessage = err.message;
            }
          }
          setError(errorMessage);
        } finally {
          setLoading(false);
        }
      }
    };
  
    window.addEventListener('message', handleOpenCartMessage);
  
    // Inform the parent window (OpenCart) that the iframe is ready to receive messages
    window.parent.postMessage({ type: 'aiFrameReady' }, '*');
  
    return () => {
      window.removeEventListener('message', handleOpenCartMessage);
    };
  }, []);

  
  const handleGenerateClick = async () => {
    if (!shoeImages || shoeImages.length === 0) {
      setError("Please upload or provide a shoe image first.");
      return;
    }

    setLoading(true);
    setError(null);
    setGeneratedImages(null);

    try {
      const resultImages = await generateImages({
        shoeImages: shoeImages, // Send all images to the AI
        feetDescription: selectedFeet.description,
        pantsDescription: selectedPants.description,
        poseDescription: selectedPose.description,
        qualityDescription: selectedQuality.description,
        hasTattoo,
        skinColorDescription: selectedSkinColor.description,
        lightingDescription: selectedLighting.description,
        backgroundDescription: selectedBackground.description,
        socksDescription: selectedSocks.description,
        socksColorDescription: selectedSocksColor.description,
        additionalPrompt: additionalPrompt,
        customPrompt: customPrompt,
        compressionQuality: selectedCompression.quality,
        generate360View: generate360View,
        generateTopBottomView: generateTopBottomView,
      });
      setGeneratedImages(resultImages);
    } catch (err: any) {
      if (err instanceof Error) {
        const message = err.message;
        if (message.includes('QUOTA_EXHAUSTED') || message.includes('API_KEY_MISSING') || message.includes('Requested entity was not found')) {
          setHasApiKey(false);
          setError("API Quota exceeded or key missing. Please select a paid API key to continue.");
        } else {
          setError(message);
        }
      } else {
        setError("An unknown error occurred during image generation.");
      }
    } finally {
      setLoading(false);
    }
  };
  
  const handleRetry = () => {
      setGeneratedImages(null);
      setError(null);
      handleGenerateClick();
  };

  const handleDeleteGeneratedImage = useCallback((index: number) => {
    setGeneratedImages(prev => {
      if (!prev) return null;
      const newImages = [...prev];
      newImages.splice(index, 1);
      return newImages.length > 0 ? newImages : null;
    });
  }, []);

  const handleAssignAllImages = () => {
    if (generatedImages && generatedImages.length > 0) {
        const isInsideIframe = window.self !== window.top;
        if (!isInsideIframe) {
            // This provides clear feedback if the app is not used as intended (embedded in OpenCart)
            alert("This feature is disabled when the app is not running inside the OpenCart admin panel. Please use the 'Assign' button from within OpenCart.");
            console.warn("Assign button clicked, but not running in an iframe. Aborting postMessage.");
            return;
        }

        // This sends all generated images to the parent window (OpenCart).
        // The OpenCart JS should be listening for the 'setAiImages' type.
        console.log(`Sending ${generatedImages.length} images to parent window via postMessage.`);
        window.parent.postMessage({
            type: 'setAiImages',
            imageDataArray: generatedImages, // Send the entire array
        }, '*'); 
    }
  };
  
  const isGenerateDisabled = !shoeImages || shoeImages.length === 0 || loading;

  return (
    <div className="bg-gray-50 min-h-screen">
      <Header />
      <main className="container mx-auto px-4 py-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column: Controls */}
          <div className="bg-white p-4 rounded-xl shadow-lg">
            <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-3">1. Your Shoe</h2>
            <ImageManager 
              onImagesUpload={handleImagesUpload} 
              onClearImages={handleClearImages}
              previewUrls={shoeImagePreviews}
              selectedIndex={selectedShoeIndex}
              onSelectIndex={setSelectedShoeIndex}
            />

            <h2 className="text-xl font-semibold text-gray-800 mt-6 mb-4 border-b pb-3">2. Customize Your Model</h2>
            
            <div className="space-y-4">
                {!hasApiKey && (
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg mb-4">
                    <p className="text-sm text-amber-800 mb-3">
                      To generate high-quality images, you must select a paid Gemini API key. 
                      <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="ml-1 underline font-medium">Learn about billing</a>.
                    </p>
                    <button
                      onClick={handleOpenKeySelection}
                      className="w-full py-2 px-4 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg transition-colors"
                    >
                      Select API Key
                    </button>
                  </div>
                )}
                <div className="flex items-center justify-between p-3 bg-gray-100 rounded-lg">
                    <label htmlFor="360-view-toggle" className="block text-sm font-medium text-gray-700">Also generate 360° view</label>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" id="360-view-toggle" className="sr-only peer" checked={generate360View} onChange={() => setGenerate360View(!generate360View)} />
                        <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-4 peer-focus:ring-indigo-300 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                    </label>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-100 rounded-lg">
                    <label htmlFor="top-bottom-view-toggle" className="block text-sm font-medium text-gray-700">Also generate Top &amp; Bottom view</label>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" id="top-bottom-view-toggle" className="sr-only peer" checked={generateTopBottomView} onChange={() => setGenerateTopBottomView(!generateTopBottomView)} />
                        <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-4 peer-focus:ring-indigo-300 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                    </label>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Foot Type</label>
                    <FeetSelector options={FEET_OPTIONS} selected={selectedFeet} onSelect={setSelectedFeet} gridCols="grid-cols-4" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Attire</label>
                    <FeetSelector options={PANTS_OPTIONS} selected={selectedPants} onSelect={setSelectedPants} gridCols="grid-cols-2" />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Socks</label>
                  <FeetSelector options={SOCKS_OPTIONS} selected={selectedSocks} onSelect={setSelectedSocks} gridCols="grid-cols-3" />
                </div>

                <div className={`transition-opacity duration-300 ${selectedSocks.id !== 'off' ? 'opacity-100' : 'opacity-25 pointer-events-none'}`}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Socks Color</label>
                  <FeetSelector options={SOCKS_COLOR_OPTIONS} selected={selectedSocksColor} onSelect={setSelectedSocksColor} gridCols="grid-cols-4" />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Skin Tone</label>
                    <FeetSelector options={SKIN_COLOR_OPTIONS} selected={selectedSkinColor} onSelect={setSelectedSkinColor} gridCols="grid-cols-4" />
                </div>
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Studio Lighting</label>
                    <FeetSelector options={LIGHTING_OPTIONS} selected={selectedLighting} onSelect={setSelectedLighting} gridCols="grid-cols-4" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Background Scene</label>
                    <FeetSelector options={BACKGROUND_OPTIONS} selected={selectedBackground} onSelect={setSelectedBackground} gridCols="grid-cols-4" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Pose</label>
                    <FeetSelector<PoseOption> options={POSE_OPTIONS} selected={selectedPose} onSelect={setSelectedPose} gridCols="grid-cols-4" />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Image Quality</label>
                    <FeetSelector<QualityOption> options={QUALITY_OPTIONS} selected={selectedQuality} onSelect={setSelectedQuality} gridCols="grid-cols-3" />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Output File Size</label>
                    <FeetSelector<CompressionOption> options={COMPRESSION_OPTIONS} selected={selectedCompression} onSelect={setSelectedCompression} gridCols="grid-cols-3" />
                </div>

                <div className="flex items-center justify-between">
                    <label className="block text-sm font-medium text-gray-700">Add Ankle Tattoo?</label>
                    <label htmlFor="tattoo-toggle" className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" id="tattoo-toggle" className="sr-only peer" checked={hasTattoo} onChange={() => setHasTattoo(!hasTattoo)} />
                        <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-4 peer-focus:ring-indigo-300 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                    </label>
                </div>
                 <div>
                    <label htmlFor="additional-prompt" className="block text-sm font-medium text-gray-700">Additional Details (Optional)</label>
                    <textarea 
                        id="additional-prompt"
                        rows={2}
                        value={additionalPrompt}
                        onChange={(e) => setAdditionalPrompt(e.target.value)}
                        placeholder="e.g., add a gold anklet, slight scuff on the shoe..."
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                    />
                    <p className="mt-2 text-xs text-gray-500">Add specific details to the generated prompt.</p>
                </div>
                 <div>
                    <label htmlFor="custom-prompt" className="block text-sm font-medium text-gray-700">Custom Prompt</label>
                    <textarea 
                        id="custom-prompt"
                        rows={3}
                        value={customPrompt}
                        onChange={(e) => setCustomPrompt(e.target.value)}
                        placeholder="Expert mode: A photorealistic image of..."
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                    />
                    <p className="mt-2 text-xs text-gray-500">Overrides all other settings if used.</p>
                </div>
            </div>

            <button
                onClick={handleGenerateClick}
                disabled={isGenerateDisabled}
                className={`w-full mt-6 py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-lg font-bold text-white transition-colors duration-200 ${isGenerateDisabled ? 'bg-indigo-300 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500'}`}
            >
              {loading ? 'Generating...' : `Generate Try-On (~$${generationCost.toFixed(4)})`}
            </button>
          </div>

          {/* Right Column: Result */}
          <div className="bg-white p-4 rounded-xl shadow-lg flex flex-col">
            <ResultDisplay 
              imageUrls={generatedImages} 
              loading={loading} 
              error={error} 
              onRetry={handleRetry}
              onAssignAllImages={handleAssignAllImages}
              onDeleteImage={handleDeleteGeneratedImage}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;