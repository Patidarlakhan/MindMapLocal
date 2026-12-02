import { generateMindMapSvg, type SvgExportOptions } from './svgGenerator';
import type { Size } from '@/types/layout';
import type { MindMapDocument, NodeId } from '@/types/mindmap';

export async function exportToPdfBlob(
  doc: MindMapDocument,
  measuredSizes: Record<NodeId, Size> = {},
  options: SvgExportOptions = {}
): Promise<Blob> {
  const { svg, width, height } = generateMindMapSvg(doc, measuredSizes, {
    ...options,
    includeBackground: options.includeBackground ?? true,
  });

  const parser = new DOMParser();
  const parsed = parser.parseFromString(svg, 'image/svg+xml');
  const svgElement = parsed.documentElement;

  const [{ jsPDF }, { svg2pdf }] = await Promise.all([
    import('jspdf'),
    import('svg2pdf.js'),
  ]);

  const pdf = new jsPDF({
    orientation: width >= height ? 'landscape' : 'portrait',
    unit: 'pt',
    format: [width, height],
  });

  await svg2pdf(svgElement, pdf, {
    x: 0,
    y: 0,
    width,
    height,
  });

  return pdf.output('blob');
}

