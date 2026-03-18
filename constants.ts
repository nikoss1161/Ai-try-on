// FIX: Import all necessary option types from the corrected types.ts.
import type { FeetOption, PantsOption, SkinColorOption, PoseOption, LightingOption, BackgroundOption, SocksOption, SocksColorOption, QualityOption, CompressionOption } from './types';
import { WalkingIcon, StandingIcon, RestingFootIcon, LowAngleIcon, SittingIcon, ShowcaseIcon, TopDownIcon, HeelViewIcon } from './components/IconComponents';

export const FEET_OPTIONS: FeetOption[] = [
  {
    id: 'female',
    label: 'Female',
    description: 'sexy female feet',
  },
  {
    id: 'male',
    label: 'Male',
    description: 'adult male feet',
  },
  {
    id: 'child',
    label: 'Child',
    description: "a child's feet",
  },
  {
    id: 'athletic',
    label: 'Athletic',
    description: 'athletic, well-defined adult feet',
  },
];

export const PANTS_OPTIONS: PantsOption[] = [
    { id: 'short', label: 'Shorts', description: 'wearing shorts that end above the knee' },
    { id: 'long', label: 'Pants', description: 'wearing long pants' },
];

export const SOCKS_OPTIONS: SocksOption[] = [
    { id: 'off', label: 'No Socks', description: 'no socks' },
    { id: 'short', label: 'Ankle Socks', description: 'short ankle socks' },
    { id: 'long', label: 'Crew Socks', description: 'long crew socks' },
];

export const SOCKS_COLOR_OPTIONS: SocksColorOption[] = [
    { id: 'white', label: 'White', description: 'white' },
    { id: 'black', label: 'Black', description: 'black' },
    { id: 'gray', label: 'Gray', description: 'gray' },
    { id: 'navy', label: 'Navy', description: 'navy blue' },
];

export const SKIN_COLOR_OPTIONS: SkinColorOption[] = [
    { id: 'light', label: 'Light', description: 'light skin tone' },
    { id: 'tan', label: 'Tan', description: 'tan skin tone' },
    { id: 'brown', label: 'Brown', description: 'brown skin tone' },
    { id: 'dark', label: 'Dark', description: 'dark skin tone' },
];

export const LIGHTING_OPTIONS: LightingOption[] = [
    { id: 'studio', label: 'Studio', description: 'Bright, even studio lighting that highlights the shoe\'s material and design without creating harsh shadows.' },
    { id: 'dramatic', label: 'Dramatic', description: 'High-contrast, dramatic side lighting creating defined shadows and highlighting texture.' },
    { id: 'soft', label: 'Soft', description: 'Soft, diffused lighting for a gentle, natural look with minimal shadows.' },
    { id: 'natural', label: 'Natural', description: 'Warm, natural sunlight, as if shot outdoors during the golden hour.' },
];

export const BACKGROUND_OPTIONS: BackgroundOption[] = [
    { id: 'studio', label: 'Studio', description: 'A clean, minimalist, solid light gray studio background.' },
    { id: 'industrial', label: 'Industrial', description: 'A modern industrial setting with polished concrete floors and textured walls.' },
    { id: 'urban', label: 'Urban', description: 'A detailed urban environment, like a clean city sidewalk or against a modern architectural feature.' },
    { id: 'nature', label: 'Nature', description: 'A minimalist natural setting, like a smooth stone surface or a wooden path.' },
    { id: 'domestic', label: 'At Home', description: 'A cozy domestic setting, like on a clean wooden floor or a soft rug near a window with natural light.' },
    { id: 'skatepark', label: 'Skatepark', description: 'A gritty, urban skatepark with concrete ramps and graffiti elements in the background.' },
    { id: 'beach', label: 'Beachside', description: 'A relaxed beachside boardwalk or clean, fine sand near the water.' },
    { id: 'office', label: 'Office', description: 'A sleek, modern office environment with minimalist furniture and clean lines.' },
];

// FIX: Added POSE_OPTIONS which was missing from this file and previously located in the wrong file.
export const POSE_OPTIONS: PoseOption[] = [
  {
    id: 'walking',
    label: 'Walking',
    description: 'A dynamic walking motion, one foot forward, capturing the shoe in mid-stride.',
    icon: WalkingIcon,
  },
  {
    id: 'standing',
    label: 'Standing',
    description: 'A relaxed standing pose, feet shoulder-width apart, one foot angled slightly outward to show the inner side of the shoe.',
    icon: StandingIcon,
  },
  {
    id: 'foot_raised',
    label: 'Resting',
    description: 'One foot resting on a slightly elevated surface like a single stair or a small block, providing a clear view of the shoe\'s sole and side.',
    icon: RestingFootIcon,
  },
   {
    id: 'sitting',
    label: 'Sitting',
    description: 'The model is sitting on a minimalist stool or bench, with one leg crossed over the other, showing the shoe from a different perspective.',
    icon: SittingIcon,
  },
  {
    id: 'one_foot_forward',
    label: 'Showcase',
    description: 'A simple, elegant standing pose with one foot placed directly in front of the other, as if on a line, showcasing the shoe\'s silhouette.',
    icon: ShowcaseIcon,
  },
   {
    id: 'top_down',
    label: 'Top-Down',
    description: 'A direct top-down view of the shoe as if looking down at one\'s feet, excellent for showing the shoe\'s shape and toe box.',
    icon: TopDownIcon,
  },
  {
    id: 'heel_view',
    label: 'Heel View',
    description: 'A standing pose viewed from directly behind, focusing on the heel design, branding, and Achilles area.',
    icon: HeelViewIcon,
  },
  {
    id: 'low_angle_step',
    label: 'Low Angle',
    description: 'A view from a slightly low angle as the model takes a step forward, emphasizing the shoe\'s design.',
    icon: LowAngleIcon,
  },
];

export const QUALITY_OPTIONS: QualityOption[] = [
  {
    id: 'standard',
    label: 'Standard',
    description: 'Good quality and fast generation. Standard detail.',
  },
  {
    id: 'high',
    label: 'High',
    description: 'Higher visual fidelity and detail. Photorealistic.',
  },
  {
    id: 'ultra',
    label: 'Ultra',
    description: 'Maximum detail, realism, and texture clarity. 8K, cinematic quality. Best for final images.',
  },
];

export const COMPRESSION_OPTIONS: CompressionOption[] = [
  {
    id: 'low',
    label: 'Web (JPEG)',
    description: 'Optimized for fastest loading. Smaller file size, good quality.',
    quality: 0.80,
  },
  {
    id: 'medium',
    label: 'Quality (JPEG)',
    description: 'A balance between file size and image quality.',
    quality: 0.92,
  },
  {
    id: 'high',
    label: 'Lossless (PNG)',
    description: 'Best image quality, potentially larger file size. Preserves original format.',
    quality: 1.0,
  },
];