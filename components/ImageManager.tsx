import React, { useState, useCallback, useRef } from 'react';
import { UploadIcon } from './IconComponents';
import { resizeImage } from '../services/geminiService';

interface ImageManagerProps {
  onImagesUpload: (images: { base64: string, mimeType: string, previewUrl: string }[]) => void;
  onClearImages: () => void;
  previewUrls: string[] | null;
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
}

export const ImageManager: React.FC<ImageManagerProps> = ({ onImagesUpload, onClearImages, previewUrls, selectedIndex, onSelectIndex }) => {
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFiles = useCallback(async (files: FileList) => {
    setError(null);
    const imageFiles = Array.from(files).filter(file => file.type.startsWith('image/'));
    
    if (imageFiles.length === 0) {
      setError('Please upload valid image files (PNG, JPG, etc.).');
      return;
    }

    try {
      const imageProcessingPromises = imageFiles.map(file => resizeImage(file));
      const processedImages = await Promise.all(imageProcessingPromises);
      onImagesUpload(processedImages);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process images.");
    }
  }, [onImagesUpload]);
  
  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      processFiles(files);
    }
  }, [processFiles]);

  const handleDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.classList.remove('border-indigo-500', 'bg-indigo-50');
    const files = event.dataTransfer.files;
    if (files && files.length > 0) {
      processFiles(files);
    }
  }, [processFiles]);

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.classList.add('border-indigo-500', 'bg-indigo-50');
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.classList.remove('border-indigo-500', 'bg-indigo-50');
  };

  const handleClickUploader = () => {
    fileInputRef.current?.click();
  };

  const hasImages = previewUrls && previewUrls.length > 0;
  const mainPreviewUrl = hasImages ? previewUrls[selectedIndex] : null;

  return (
    <div>
        {/* Main Preview Area */}
        <div
            onClick={!hasImages ? handleClickUploader : undefined}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            className={`relative flex justify-center items-center w-full aspect-square border-2 border-dashed rounded-lg transition-colors duration-200 ${!hasImages ? 'border-gray-300 cursor-pointer hover:border-indigo-400' : 'border-gray-200'}`}
        >
            <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple // Allow multiple files to be selected
            className="hidden"
            onChange={handleFileChange}
            onClick={(e) => (e.currentTarget.value = '')} // Allow re-selecting the same file(s)
            />
            {mainPreviewUrl ? (
            <img src={mainPreviewUrl} alt="Selected shoe preview" className="object-contain h-full w-full rounded-lg p-2" />
            ) : (
            <div className="text-center text-gray-500 pointer-events-none">
                <UploadIcon />
                <p className="mt-2 font-semibold">Click to upload or drag & drop</p>
                <p className="text-xs">PNG, JPG, WEBP (max 10MB)</p>
            </div>
            )}
        </div>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        
        {/* Thumbnail and Clear Button Container */}
        {hasImages && (
            <div className="mt-4">
                <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-gray-600">
                        {previewUrls.length} image{previewUrls.length > 1 ? 's' : ''} loaded
                    </span>
                    <button
                        onClick={onClearImages}
                        type="button"
                        className="text-sm font-semibold text-red-600 hover:text-red-800 transition-colors"
                    >
                        Clear All
                    </button>
                </div>
                {previewUrls.length > 1 && (
                    <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-3">
                        {previewUrls.map((url, index) => (
                            <button
                                key={index}
                                onClick={() => onSelectIndex(index)}
                                type="button"
                                aria-pressed={index === selectedIndex}
                                className={`relative aspect-square w-full rounded-md overflow-hidden border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 ${
                                    index === selectedIndex ? 'border-indigo-500' : 'border-transparent hover:border-indigo-400'
                                }`}
                            >
                                <img src={url} alt={`Shoe thumbnail ${index + 1}`} className="object-cover h-full w-full" />
                            </button>
                        ))}
                    </div>
                )}
            </div>
        )}
    </div>
  );
};