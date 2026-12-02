import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileJson, X } from 'lucide-react';
import {
  sanitizeFilename,
  triggerBlobDownload,
} from '@/services/export/download';
import { exportToMarkdown } from '@/services/export/markdownExporter';
import { exportToPdfBlob } from '@/services/export/pdfExporter';
import { exportToPngBlob } from '@/services/export/pngExporter';
import { generateMindMapSvg } from '@/services/export/svgGenerator';
import { useMindMapStore } from '@/store/useMindMapStore';
import { useUIStore } from '@/store/useUIStore';

export type ExportFormat = 'png' | 'svg' | 'pdf' | 'markdown';

export interface ExportDialogProps {
  onClose: () => void;
}

const FORMAT_TABS: { id: ExportFormat; label: string }[] = [
  { id: 'png', label: 'PNG' },
  { id: 'svg', label: 'SVG' },
  { id: 'pdf', label: 'PDF' },
  { id: 'markdown', label: 'Markdown' },
];

export function ExportDialog({ onClose }: ExportDialogProps) {
  const doc = useMindMapStore((s) => s.doc);
  const nodeSizes = useUIStore((s) => s.nodeSizes);

  const [format, setFormat] = useState<ExportFormat>('png');
  const [pngScale, setPngScale] = useState<1 | 2 | 3>(2);
  const [includeBackground, setIncludeBackground] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const svgResult = useMemo(
    () => generateMindMapSvg(doc, nodeSizes, { includeBackground }),
    [doc, nodeSizes, includeBackground]
  );

  const markdownText = useMemo(() => exportToMarkdown(doc), [doc]);

  const baseName = sanitizeFilename(doc.title || 'mindmap');

  const handleDownload = async () => {
    setErrorMsg(null);
    setIsExporting(true);
    try {
      if (format === 'svg') {
        const blob = new Blob([svgResult.svg], {
          type: 'image/svg+xml;charset=utf-8',
        });
        triggerBlobDownload(blob, `${baseName}.svg`);
      } else if (format === 'png') {
        const blob = await exportToPngBlob(doc, nodeSizes, {
          scale: pngScale,
          includeBackground,
        });
        triggerBlobDownload(blob, `${baseName}.png`);
      } else if (format === 'pdf') {
        const blob = await exportToPdfBlob(doc, nodeSizes, {
          includeBackground: true,
        });
        triggerBlobDownload(blob, `${baseName}.pdf`);
      } else {
        const blob = new Blob([markdownText], {
          type: 'text/markdown;charset=utf-8',
        });
        triggerBlobDownload(blob, `${baseName}.md`);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Export failed. Please try again.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadJson = () => {
    const json = JSON.stringify(doc, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    triggerBlobDownload(blob, `${baseName}.mindmap.json`);
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard?.writeText(markdownText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setErrorMsg('Clipboard access unavailable in this browser.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Export mind map"
        className="w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col"
        style={{
          backgroundColor: 'var(--surface-bg)',
          borderColor: 'var(--surface-border)',
          color: 'var(--surface-fg)',
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-3.5 border-b"
          style={{ borderColor: 'var(--surface-border)' }}
        >
          <h2 className="text-base font-semibold">Export mind map</h2>
          <button
            type="button"
            aria-label="Close export dialog"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {/* Format Tabs */}
          <div
            role="tablist"
            aria-label="Export format"
            className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-white/5"
          >
            {FORMAT_TABS.map((tab) => {
              const active = format === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => {
                    setFormat(tab.id);
                    setErrorMsg(null);
                  }}
                  className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#252740] shadow-xs text-violet-700 dark:text-violet-300'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Preview */}
          {format === 'markdown' ? (
            <pre
              data-testid="markdown-preview"
              className="max-h-56 overflow-auto rounded-xl border p-3.5 text-xs font-mono leading-relaxed select-text bg-slate-50 dark:bg-black/25"
              style={{ borderColor: 'var(--surface-border)' }}
            >
              {markdownText}
            </pre>
          ) : (
            <div
              data-testid="svg-preview"
              className="h-56 rounded-xl border overflow-hidden flex items-center justify-center p-3"
              style={{
                borderColor: 'var(--surface-border)',
                backgroundColor: includeBackground
                  ? doc.theme.mode === 'dark'
                    ? '#0f101a'
                    : '#f8f9fc'
                  : 'transparent',
              }}
              dangerouslySetInnerHTML={{
                __html: svgResult.svg.replace(
                  `<svg `,
                  `<svg style="max-width:100%;max-height:100%;width:auto;height:auto;" `
                ),
              }}
            />
          )}

          {/* Format Options */}
          {format !== 'markdown' && (
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              {format === 'png' ? (
                <div className="flex items-center gap-1.5">
                  <span className="opacity-70 font-medium">Resolution:</span>
                  {([1, 2, 3] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={pngScale === s}
                      onClick={() => setPngScale(s)}
                      className={`px-2 py-1 rounded-md border font-semibold cursor-pointer ${
                        pngScale === s
                          ? 'border-violet-600 bg-violet-600/10 text-violet-700 dark:text-violet-300'
                          : 'border-transparent bg-slate-100 dark:bg-white/5'
                      }`}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
              ) : (
                <span className="opacity-70">
                  {format === 'svg'
                    ? 'Crisp editable vector SVG'
                    : 'Vector PDF auto-sized to map'}
                </span>
              )}

              {format !== 'pdf' && (
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeBackground}
                    onChange={(e) => setIncludeBackground(e.target.checked)}
                    className="accent-violet-600 cursor-pointer"
                  />
                  <span>Include background</span>
                </label>
              )}
            </div>
          )}

          {errorMsg && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400">
              {errorMsg}
            </p>
          )}
        </div>

        <div
          className="flex items-center justify-between gap-2 px-5 py-3.5 border-t"
          style={{ borderColor: 'var(--surface-border)' }}
        >
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
            style={{ borderColor: 'var(--surface-border)' }}
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>Backup JSON</span>
          </button>

          <div className="flex items-center gap-2">
            {format === 'markdown' && (
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                style={{ borderColor: 'var(--surface-border)' }}
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Markdown</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              disabled={isExporting}
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: 'var(--accent-export)',
                color: 'var(--accent-export-fg)',
              }}
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {isExporting
                  ? 'Exporting...'
                  : `Download ${format === 'markdown' ? 'MD' : format.toUpperCase()}`}
              </span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

