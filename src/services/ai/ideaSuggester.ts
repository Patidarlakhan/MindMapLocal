import type { MindMapDocument, NodeId } from '@/types/mindmap';

export interface SuggestionContext {
  nodeText: string;
  rootText: string;
  existingChildren: string[];
  siblingTexts: string[];
}

export interface IdeaSuggesterProvider {
  id: string;
  label: string;
  suggest(ctx: SuggestionContext): Promise<string[]>;
}

const DOMAIN_SUGGESTION_TEMPLATES: {
  pattern: RegExp;
  ideas: string[];
}[] = [
  {
    pattern: /export|share|publish|output|format/i,
    ideas: [
      'High-DPI PNG',
      'Editable SVG',
      'Vector PDF',
      'Markdown Outline',
      'JSON Backup',
    ],
  },
  {
    pattern: /roadmap|launch|release|plan|milestone|phase/i,
    ideas: [
      'MVP Scope',
      'Key Milestones',
      'Success Metrics',
      'Risks & Mitigations',
      'Launch Checklist',
    ],
  },
  {
    pattern: /market|growth|user|customer|product|strategy/i,
    ideas: [
      'Target Audience',
      'Value Proposition',
      'Acquisition Channels',
      'Pricing Model',
      'Retention Loops',
    ],
  },
  {
    pattern: /design|ui|ux|theme|layout|style/i,
    ideas: [
      'Color Palette',
      'Typography Scale',
      'Dark Mode Tokens',
      'Keyboard Flow',
      'Accessibility',
    ],
  },
  {
    pattern: /test|qa|bug|quality|perf|scale/i,
    ideas: [
      'Unit Tests',
      'Integration Suite',
      'Performance Budget',
      'Edge Cases',
      'Error Recovery',
    ],
  },
];

export class LocalSmartSuggester implements IdeaSuggesterProvider {
  id = 'local-smart';
  label = 'Smart Local Brainstorm';

  async suggest(ctx: SuggestionContext): Promise<string[]> {
    const existingSet = new Set(
      ctx.existingChildren.map((s) => s.trim().toLowerCase())
    );

    const matched = DOMAIN_SUGGESTION_TEMPLATES.find((t) =>
      t.pattern.test(ctx.nodeText)
    );

    const baseCandidates = matched
      ? matched.ideas
      : [
          `Key Goals for ${ctx.nodeText}`,
          `Action Steps`,
          `Resources Needed`,
          `Open Questions`,
          `Potential Risks`,
        ];

    const filtered = baseCandidates.filter(
      (idea) => !existingSet.has(idea.toLowerCase())
    );

    if (filtered.length >= 3) {
      return filtered.slice(0, 5);
    }

    const fallbacks = [
      'Next Steps',
      'Dependencies',
      'Timeline',
      'Owner & Notes',
      'Success Criteria',
    ].filter((idea) => !existingSet.has(idea.toLowerCase()));

    return [...filtered, ...fallbacks].slice(0, 5);
  }
}

export class OpenAICompatibleSuggester implements IdeaSuggesterProvider {
  id = 'openai-byok';
  label = 'OpenAI API (BYOK)';
  private apiKey: string;
  private model: string;

  constructor(apiKey: string, model = 'gpt-4o-mini') {
    this.apiKey = apiKey.trim();
    this.model = model;
  }

  async suggest(ctx: SuggestionContext): Promise<string[]> {
    if (!this.apiKey) {
      throw new Error('Please enter an API key first.');
    }

    const prompt = [
      `Mind map root topic: "${ctx.rootText}".`,
      `Selected node: "${ctx.nodeText}".`,
      ctx.existingChildren.length > 0
        ? `Existing children: ${ctx.existingChildren.join(', ')}.`
        : '',
      'Suggest 5 concise, distinct child node labels (2-5 words each).',
      'Return ONLY a JSON array of strings.',
    ]
      .filter(Boolean)
      .join(' ');

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      throw new Error(`AI request failed (${response.status}).`);
    }

    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content ?? '[]';
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error('Could not parse suggestions from AI response.');
    }

    const parsed = JSON.parse(jsonMatch[0]) as unknown;
    if (!Array.isArray(parsed)) {
      throw new Error('AI response was not a list.');
    }

    return parsed
      .filter((item): item is string => typeof item === 'string')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 5);
  }
}

export function buildSuggestionContext(
  doc: MindMapDocument,
  nodeId: NodeId
): SuggestionContext | null {
  const node = doc.nodes[nodeId];
  const root = doc.nodes[doc.rootId];
  if (!node || !root) return null;

  const existingChildren = node.childrenIds
    .map((id) => doc.nodes[id]?.text)
    .filter((t): t is string => Boolean(t));

  const parent = node.parentId ? doc.nodes[node.parentId] : null;
  const siblingTexts = parent
    ? parent.childrenIds
        .filter((id) => id !== nodeId)
        .map((id) => doc.nodes[id]?.text)
        .filter((t): t is string => Boolean(t))
    : [];

  return {
    nodeText: node.text,
    rootText: root.text,
    existingChildren,
    siblingTexts,
  };
}

