import { generateMindMapSvg, type SvgExportOptions } from './svgGenerator';
import type { Size } from '@/types/layout';
import type { MindMapDocument, NodeId } from '@/types/mindmap';

export interface PngExportOptions extends SvgExportOptions {
  scale?: 1 | 2 | 3;
}

export async function exportToPngBlob(
  doc: MindMapDocument,
  measuredSizes: Record<NodeId, Size> = {},
  options: PngExportOptions = {}
): Promise<Blob> {
  const scale = options.scale ?? 2;
  const { svg, width, height } = generateMindMapSvg(doc, measuredSizes, options);

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to load SVG into Image'));
      image.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable');
    }

    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, width, height);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to encode PNG blob'));
        }
      }, 'image/png');
    });

    return pngBlob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

