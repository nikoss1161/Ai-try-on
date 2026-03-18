// FIX: Import React type to resolve 'Cannot find namespace 'React'' error.
import type React from 'react';

declare global {
  interface Window {
    aistudio?: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

// FIX: This file now correctly defines the type interfaces for the different options.
// All constant definitions have been moved to constants.ts.
export interface FeetOption {
  id: string;
  label: string;
  description: string;
}

export interface PantsOption {
  id: string;
  label: string;
  description: string;
}

export interface SkinColorOption {
  id: string;
  label: string;
  description: string;
}

export interface LightingOption {
  id: string;
  label: string;
  description: string;
}

export interface BackgroundOption {
  id: string;
  label: string;
  description: string;
}

export interface PoseOption {
  id: string;
  label: string;
  description: string;
  icon: React.FC<{ className?: string }>;
}

export interface SocksOption {
  id: string;
  label: string;
  description: string;
}

export interface SocksColorOption {
  id: string;
  label: string;
  description: string;
}

export interface QualityOption {
  id: string;
  label: string;
  description: string;
}

export interface CompressionOption {
  id: string;
  label: string;
  description: string;
  quality: number;
}