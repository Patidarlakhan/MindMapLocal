export interface BranchPalette {
  id: string;
  name: string;
  colors: string[];
}

export const STUDIO_VIBRANT_PALETTE: BranchPalette = {
  id: 'studio-vibrant',
  name: 'Studio Vibrant',
  colors: [
    '#7c3aed', // Purple
    '#d97706', // Amber / Orange
    '#db2777', // Pink / Magenta
    '#0d9488', // Teal
    '#2563eb', // Blue
    '#dc2626', // Coral Red
    '#16a34a', // Emerald
  ],
};

export const OCEAN_COOL_PALETTE: BranchPalette = {
  id: 'ocean-cool',
  name: 'Ocean Cool',
  colors: [
    '#4f46e5',
    '#0284c7',
    '#0891b2',
    '#0d9488',
    '#2563eb',
    '#7c3aed',
  ],
};

export const WARM_SUNSET_PALETTE: BranchPalette = {
  id: 'warm-sunset',
  name: 'Warm Sunset',
  colors: [
    '#ea580c',
    '#e11d48',
    '#d97706',
    '#9333ea',
    '#dc2626',
    '#ca8a04',
  ],
};

export const MONOCHROME_PALETTE: BranchPalette = {
  id: 'monochrome',
  name: 'Slate Minimal',
  colors: ['#334155', '#475569', '#64748b', '#1e293b'],
};

export const DEFAULT_BRANCH_PALETTES: BranchPalette[] = [
  STUDIO_VIBRANT_PALETTE,
  OCEAN_COOL_PALETTE,
  WARM_SUNSET_PALETTE,
  MONOCHROME_PALETTE,
];

export function getPaletteById(paletteId: string): BranchPalette {
  return (
    DEFAULT_BRANCH_PALETTES.find((p) => p.id === paletteId) ??
    STUDIO_VIBRANT_PALETTE
  );
}
