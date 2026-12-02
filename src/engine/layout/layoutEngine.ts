import type { LayoutResult, Size } from '@/types/layout';
import type { MindMapDocument, NodeId } from '@/types/mindmap';
import { computeLogicChartLayout } from './logicChartLayout';
import { computeMindMapLayout } from './mindMapLayout';
import { computeOrgChartLayout } from './orgChartLayout';

export function computeLayout(
  doc: MindMapDocument,
  measuredSizes: Record<NodeId, Size> = {}
): LayoutResult {
  switch (doc.layout.type) {
    case 'logic-right':
      return computeLogicChartLayout(doc, 'right', measuredSizes);
    case 'logic-left':
      return computeLogicChartLayout(doc, 'left', measuredSizes);
    case 'org-chart':
      return computeOrgChartLayout(doc, measuredSizes);
    case 'mindmap':
    default:
      return computeMindMapLayout(doc, measuredSizes);
  }
}

