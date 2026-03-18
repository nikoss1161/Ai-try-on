import React, { useState, useRef, useEffect } from 'react';
import { Spinner } from './Spinner';
import { DownloadIcon, RefreshIcon, CollectionIcon, ZoomInIcon, ZoomOutIcon, ResetZoomIcon, ZipIcon, TrashIcon } from './IconComponents';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

interface ResultDisplayProps {
  imageUrls: string[] | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onAssignAllImages: () => void;
  onDeleteImage: (index: number) => void;
}

const MAX_SCALE = 5;
const MIN_SCALE = 1;

export const ResultDisplay: React.FC<ResultDisplayProps> = ({ imageUrls, loading, error, onRetry, onAssignAllImages, onDeleteImage }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scale, setScale] = useState(MIN_SCALE);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [startPan, setStartPan] = useState({ x: 0, y: 0 });
  const [isZipping, setIsZipping] = useState(false);
  const imageContainerRef = useRef<HTMLDivElement>(null);
  const thumbnailsContainerRef = useRef<HTMLDivElement>(null);

  const imageSrc = imageUrls && imageUrls.length > selectedIndex ? imageUrls[selectedIndex] : null;

  useEffect(() => {
    // Reset zoom, pan, and selection when a new set of images is loaded or generation starts
    setScale(MIN_SCALE);
    setPosition({ x: 0, y: 0 });
    setSelectedIndex(0);
  }, [imageUrls, loading]);

  useEffect(() => {
    // Adjust selectedIndex if it's out of bounds after deletion
    if (imageUrls && selectedIndex >= imageUrls.length) {
      setSelectedIndex(Math.max(0, imageUrls.length - 1));
    }
  }, [imageUrls, selectedIndex]);

  useEffect(() => {
    // Scroll the selected thumbnail into view if the container exists
    if (thumbnailsContainerRef.current) {
        const selectedThumb = thumbnailsContainerRef.current.children[selectedIndex] as HTMLElement;
        if (selectedThumb) {
            selectedThumb.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
                inline: 'center'
            });
        }
    }
  }, [selectedIndex]);

  const handleDownloadAll = async () => {
    if (!imageUrls || imageUrls.length === 0) return;
    
    setIsZipping(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder("generated-images");
      
      if (!folder) throw new Error("Could not create folder in ZIP");

      // Add each image to the zip
      for (let i = 0; i < imageUrls.length; i++) {
        const url = imageUrls[i];
        // Data URL format: data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...
        const base64Data = url.split(',')[1];
        const mimeType = url.split(',')[0].split(':')[1].split(';')[0];
        const extension = mimeType.split('/')[1] || 'png';
        
        folder.file(`shoe-image-${i + 1}.${extension}`, base64Data, { base64: true });
      }

      const content = await zip.generateAsync({ type: "blob" });
      saveAs(content, "ai-shoe-images.zip");
    } catch (err) {
      console.error("Error creating ZIP:", err);
      alert("Failed to create ZIP file. Please try downloading images individually.");
    } finally {
      setIsZipping(false);
    }
  };

  const clampPosition = (pos: { x: number; y: number }, currentScale: number) => {
    const container = imageContainerRef.current;
    if (!container) return pos;

    const { width, height } = container.getBoundingClientRect();
    const scaledWidth = width * currentScale;
    const scaledHeight = height * currentScale;

    const overflowX = scaledWidth > width ? (scaledWidth - width) / 2 : 0;
    const overflowY = scaledHeight > height ? (scaledHeight - height) / 2 : 0;
    
    const clampedX = Math.max(-overflowX, Math.min(overflowX, pos.x));
    const clampedY = Math.max(-overflowY, Math.min(overflowY, pos.y));
    
    return { x: clampedX, y: clampedY };
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!imageSrc || loading) return;
    
    if (e.ctrlKey || e.metaKey) {
        e.preventDefault(); 

        const container = imageContainerRef.current;
        if (!container) return;

        const rect = container.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const delta = e.deltaY * -0.005;
        const newScale = Math.max(MIN_SCALE, Math.min(scale + delta, MAX_SCALE));
        
        if (newScale === scale) return;

        const scaleChange = newScale / scale;
        const newX = x - (x - position.x) * scaleChange;
        const newY = y - (y - position.y) * scaleChange;

        const clampedPosition = clampPosition({ x: newX, y: newY }, newScale);
        
        setPosition(clampedPosition);
        setScale(newScale);
    }
  };
  
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!imageSrc || loading || scale <= MIN_SCALE) return;
    e.preventDefault();
    setIsPanning(true);
    setStartPan({ x: e.clientX - position.x, y: e.clientY - position.y });
  };
  
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isPanning || !imageSrc || loading) return;
    e.preventDefault();
    const newPos = { x: e.clientX - startPan.x, y: e.clientY - startPan.y };
    setPosition(clampPosition(newPos, scale));
  };
  
  const handleMouseUpOrLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isPanning) {
      e.preventDefault();
      setIsPanning(false);
    }
  };
  
  const handleZoomIn = () => {
    const newScale = Math.min(scale * 1.5, MAX_SCALE);
    const newPos = { x: position.x * 1.5, y: position.y * 1.5 };
    setScale(newScale);
    setPosition(clampPosition(newPos, newScale));
  };
  
  const handleZoomOut = () => {
    const newScale = Math.max(MIN_SCALE, scale / 1.5);
    if (newScale === MIN_SCALE) {
      setPosition({ x: 0, y: 0 });
    } else {
      const newPos = { x: position.x / 1.5, y: position.y / 1.5 };
      setPosition(clampPosition(newPos, newScale));
    }
    setScale(newScale);
  };
  
  const handleReset = () => {
    setScale(MIN_SCALE);
    setPosition({ x: 0, y: 0 });
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div className="text-center">
          <Spinner />
          <p className="mt-4 text-gray-600 font-medium">Generating your images...</p>
          <p className="mt-2 text-sm text-gray-500">This may take a moment. Please wait.</p>
        </div>
      );
    }
    if (error) {
      return (
        <div className="text-center p-4">
          <p className="text-red-600 font-semibold">Generation Failed</p>
          <p className="mt-2 text-sm text-red-500 break-words">{error}</p>
        </div>
      );
    }
    if (imageSrc) {
      return (
        <img 
          src={imageSrc} 
          alt={`Generated virtual try-on ${selectedIndex + 1}`}
          className={`w-full h-full object-contain transition-transform duration-100 ease-out ${isPanning ? 'cursor-grabbing' : scale > 1 ? 'cursor-grab' : ''}`}
          style={{ 
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            willChange: 'transform'
          }}
          draggable="false"
        />
      );
    }
    return (
      <div className="text-center text-gray-500">
        <p>Your generated image will appear here.</p>
      </div>
    );
  };
  
  const hasImages = imageUrls && imageUrls.length > 0;

  return (
    <div className="w-full flex flex-col h-full">
      <h2 className="text-xl font-semibold text-gray-800 mb-4 text-center border-b pb-3">3. View Result</h2>
      <div 
        ref={imageContainerRef}
        className="relative group w-full flex-grow aspect-[4/5] bg-gray-100 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-300 overflow-hidden"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
      >
        {renderContent()}
        {imageSrc && !loading && (
          <>
            <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-gray-900/60 text-white text-xs font-semibold rounded-full px-2.5 py-1 backdrop-blur-sm select-none pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                Hold <kbd className="font-sans text-xs font-semibold bg-gray-700/80 rounded px-1 py-0.5 border border-gray-500">Ctrl</kbd> + Scroll to Zoom
            </div>

            <div className="absolute bottom-3 right-3 flex items-center bg-gray-900/60 rounded-lg p-1 space-x-1 backdrop-blur-sm">
                <button onClick={handleZoomOut} disabled={scale <= MIN_SCALE} className="p-1.5 text-white rounded-md hover:bg-white/20 disabled:text-gray-400 disabled:hover:bg-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-white" aria-label="Zoom out">
                    <ZoomOutIcon className="h-5 w-5" />
                </button>
                <button onClick={handleZoomIn} disabled={scale >= MAX_SCALE} className="p-1.5 text-white rounded-md hover:bg-white/20 disabled:text-gray-400 disabled:hover:bg-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-white" aria-label="Zoom in">
                    <ZoomInIcon className="h-5 w-5" />
                </button>
                <button onClick={handleReset} disabled={scale === MIN_SCALE} className="p-1.5 text-white rounded-md hover:bg-white/20 disabled:text-gray-400 disabled:hover:bg-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-white" aria-label="Reset zoom">
                    <ResetZoomIcon className="h-5 w-5" />
                </button>
            </div>
            {scale > 1 && (
                <div className="absolute bottom-3 left-3 bg-gray-900/60 text-white text-xs font-semibold rounded-full px-2.5 py-1 backdrop-blur-sm select-none">
                    {Math.round(scale * 100)}%
                </div>
            )}
          </>
        )}
      </div>

       {hasImages && !loading && imageUrls.length > 1 && (
        <div className="mt-3">
          <div ref={thumbnailsContainerRef} className="flex space-x-2 overflow-x-auto p-1 -mx-1">
            {imageUrls.map((url, index) => (
              <div key={index} className="relative flex-shrink-0">
                <button
                  onClick={() => setSelectedIndex(index)}
                  type="button"
                  aria-pressed={index === selectedIndex}
                  className={`relative h-16 w-16 rounded-md overflow-hidden border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 ${
                    index === selectedIndex ? 'border-indigo-500' : 'border-transparent hover:border-indigo-400'
                  }`}
                >
                  <img src={url} alt={`Thumbnail ${index + 1}`} className="object-cover h-full w-full" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteImage(index);
                  }}
                  className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 shadow-md hover:bg-red-600 transition-colors focus:outline-none focus:ring-2 focus:ring-red-400"
                  aria-label={`Delete image ${index + 1}`}
                >
                  <TrashIcon className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {hasImages && !loading && (
        <div className="mt-3 space-y-2">
           <button
              onClick={onAssignAllImages}
              aria-label="Assign all generated images to the product, replacing existing ones"
              className="w-full flex items-center justify-center bg-indigo-600 text-white font-bold py-2.5 px-4 rounded-lg shadow-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-transform transform hover:scale-105"
            >
              <CollectionIcon />
              <span>Assign All Images</span>
            </button>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={handleDownloadAll}
                disabled={isZipping}
                aria-label="Download all generated images as a ZIP file"
                className={`flex flex-col items-center justify-center bg-amber-600 text-white font-bold py-2 px-1 rounded-lg shadow-md hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 transition-transform transform hover:scale-105 ${isZipping ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {isZipping ? <Spinner className="h-4 w-4 mb-1" /> : <ZipIcon className="h-4 w-4 mb-1" />}
                <span className="text-[10px] uppercase tracking-tighter">All (ZIP)</span>
              </button>
              <a
                href={imageSrc ?? undefined}
                download={`ai-shoe-image-${selectedIndex + 1}.jpg`}
                aria-label="Download selected image"
                className={`flex flex-col items-center justify-center bg-gray-600 text-white font-bold py-2 px-1 rounded-lg shadow-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-transform transform hover:scale-105 ${!imageSrc ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <DownloadIcon className="h-4 w-4 mb-1" />
                <span className="text-[10px] uppercase tracking-tighter">Selected</span>
              </a>
              <button
                  onClick={onRetry}
                  aria-label="Retry image generation with the same settings"
                  className="flex flex-col items-center justify-center bg-red-600 text-white font-bold py-2 px-1 rounded-lg shadow-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-transform transform hover:scale-105"
              >
                  <RefreshIcon className="h-4 w-4 mb-1" />
                  <span className="text-[10px] uppercase tracking-tighter">Retry</span>
              </button>
            </div>
        </div>
      )}
      {error && !loading && (
          <div className="mt-3">
              <button
                  onClick={onRetry}
                  aria-label="Retry image generation"
                  className="w-full flex items-center justify-center bg-indigo-600 text-white font-bold py-2.5 px-4 rounded-lg shadow-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-transform transform hover:scale-105"
              >
                  <RefreshIcon />
                  <span>Try Again</span>
              </button>
          </div>
      )}
    </div>
  );
};