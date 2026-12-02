import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { countSubtreeNodes } from '@/engine/treeOps';
import { useMindMapStore } from '@/store/useMindMapStore';
import { useUIStore } from '@/store/useUIStore';
import type { NodeId } from '@/types/mindmap';

export interface MindMapNodeProps {
  nodeId: NodeId;
  x: number;
  y: number;
  branchColor: string;
  depth: number;
  side: 'left' | 'right' | 'down';
  onStartDrag?: (nodeId: NodeId, e: PointerEvent<HTMLDivElement>) => void;
}

export function MindMapNode({
  nodeId,
  x,
  y,
  branchColor,
  depth,
  side,
  onStartDrag,
}: MindMapNodeProps) {
  const node = useMindMapStore((s) => s.doc.nodes[nodeId]);
  const isRoot = useMindMapStore((s) => s.doc.rootId === nodeId);
  const renameNode = useMindMapStore((s) => s.renameNode);
  const addChild = useMindMapStore((s) => s.addChild);
  const addCrossLink = useMindMapStore((s) => s.addCrossLink);
  const toggleCollapse = useMindMapStore((s) => s.toggleCollapse);
  const descendantCount = useMindMapStore((s) => {
    const target = s.doc.nodes[nodeId];
    if (!target || !target.collapsed) return 0;
    return Math.max(0, countSubtreeNodes(s.doc, nodeId) - 1);
  });

  const isSelected = useUIStore((s) => s.selectedNodeIds.includes(nodeId));
  const isHighlighted = useUIStore((s) =>
    s.highlightedNodeIds.includes(nodeId)
  );
  const isEditing = useUIStore((s) => s.editingNodeId === nodeId);
  const linkingFromId = useUIStore((s) => s.linkingFromId);
  const activeDrag = useUIStore((s) =>
    s.dragState?.nodeId === nodeId ? s.dragState : null
  );
  const editInitialDraft = useUIStore((s) =>
    s.editingNodeId === nodeId ? s.editInitialDraft : null
  );
  const selectNode = useUIStore((s) => s.selectNode);
  const toggleSelectNode = useUIStore((s) => s.toggleSelectNode);
  const startEditing = useUIStore((s) => s.startEditing);
  const stopEditing = useUIStore((s) => s.stopEditing);
  const setLinkingFromId = useUIStore((s) => s.setLinkingFromId);
  const setNodeSize = useUIStore((s) => s.setNodeSize);

  const elRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const cancelledRef = useRef(false);
  const committedRef = useRef(false);

  const [draft, setDraft] = useState('');

  // Initialize local draft and focus textarea whenever entering edit mode
  useEffect(() => {
    if (!isEditing || !node) return;
    cancelledRef.current = false;
    committedRef.current = false;

    const initialValue =
      editInitialDraft !== null ? editInitialDraft : node.text;
    setDraft(initialValue);

    const frame = requestAnimationFrame(() => {
      const ta = textareaRef.current;
      if (!ta) return;
      ta.focus();
      if (editInitialDraft !== null) {
        const len = initialValue.length;
        ta.setSelectionRange(len, len);
      } else {
        ta.select();
      }
    });

    // Also focus immediately in test environments where RAF may lag
    if (textareaRef.current) {
      textareaRef.current.focus();
      if (editInitialDraft !== null) {
        const len = initialValue.length;
        textareaRef.current.setSelectionRange(len, len);
      } else {
        textareaRef.current.select();
      }
    }

    return () => cancelAnimationFrame(frame);
  }, [isEditing, editInitialDraft, nodeId]);

  useEffect(() => {
    const el = elRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const reportSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const zoom = useUIStore.getState().viewport.zoom || 1;
        setNodeSize(nodeId, {
          width: rect.width / zoom,
          height: rect.height / zoom,
        });
      }
    };

    reportSize();
    const observer = new ResizeObserver(reportSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [nodeId, setNodeSize, node?.text, node?.style?.fontSize, isEditing, draft]);

  if (!node) return null;

  const style = node.style ?? {};
  const shape = style.shape ?? 'pill';
  const borderColor = style.borderColor ?? branchColor;
  const backgroundColor =
    shape === 'underline'
      ? 'transparent'
      : style.backgroundColor ??
        (isRoot ? 'var(--root-bg)' : 'var(--surface-bg)');
  const textColor =
    style.textColor ?? (isRoot ? 'var(--root-fg)' : 'var(--surface-fg)');
  const borderWidth = style.borderWidth ?? (isRoot ? 3 : depth === 1 ? 2.5 : 1.75);
  const fontSize = style.fontSize ?? (isRoot ? 18 : depth === 1 ? 15 : 13.5);
  const fontWeight =
    style.fontWeight ?? (isRoot ? 'bold' : depth === 1 ? 'semibold' : 'medium');
  const fontStyle = style.fontStyle ?? 'normal';
  const textDecoration = style.textDecoration ?? 'none';

  const shapeClass =
    shape === 'rounded-rect'
      ? 'rounded-xl'
      : shape === 'rectangle'
        ? 'rounded-sm'
        : shape === 'underline'
          ? 'rounded-none border-t-0 border-l-0 border-r-0'
          : 'rounded-full';

  const hasChildren = node.childrenIds.length > 0;

  const commitDraft = () => {
    if (cancelledRef.current || committedRef.current) return;
    committedRef.current = true;
    renameNode(nodeId, draft);
    stopEditing();
  };

  const isDragging = activeDrag !== null;
  const renderX = activeDrag ? x + activeDrag.deltaWorld.x : x;
  const renderY = activeDrag ? y + activeDrag.deltaWorld.y : y;
  const isLinkSource = linkingFromId === nodeId;

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();

    if (linkingFromId) {
      if (linkingFromId !== nodeId) {
        addCrossLink(linkingFromId, nodeId);
        selectNode(nodeId);
      }
      setLinkingFromId(null);
      return;
    }

    if (!isEditing) {
      if (e.shiftKey) {
        toggleSelectNode(nodeId);
        return;
      }
      selectNode(nodeId);
      onStartDrag?.(nodeId, e);
    }
  };

  const handleDoubleClick = (e: MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    startEditing(nodeId);
  };

  const handleCollapseClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    toggleCollapse(nodeId);
  };

  const handleEditorChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setDraft(e.target.value);
  };

  const handleEditorKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      cancelledRef.current = true;
      stopEditing();
      return;
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      commitDraft();
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      commitDraft();
      const createdId = addChild(nodeId);
      if (createdId) {
        startEditing(createdId);
      }
      return;
    }

    // Prevent Backspace/Delete/Arrows from bubbling to global shortcuts
    e.stopPropagation();
  };

  return (
    <div
      ref={elRef}
      role="treeitem"
      aria-selected={isSelected}
      aria-expanded={hasChildren ? !node.collapsed : undefined}
      data-node-id={nodeId}
      data-depth={depth}
      data-editing={isEditing ? 'true' : 'false'}
      onPointerDown={handlePointerDown}
      onDoubleClick={handleDoubleClick}
      style={{
        transform: `translate3d(${renderX}px, ${renderY}px, 0)`,
        backgroundColor,
        color: textColor,
        borderColor,
        borderWidth: `${borderWidth}px`,
        fontSize: `${fontSize}px`,
        fontWeight,
        fontStyle,
        textDecoration,
        opacity: isDragging ? 0.72 : 1,
        zIndex: isDragging ? 30 : undefined,
        boxShadow:
          isSelected || isLinkSource
            ? isRoot
              ? '0 0 0 4px rgba(124, 58, 237, 0.28), 0 6px 18px rgba(20, 17, 34, 0.16)'
              : '0 0 0 3px rgba(124, 58, 237, 0.28), 0 4px 12px rgba(15, 23, 42, 0.08)'
            : isHighlighted
              ? '0 0 0 3px rgba(245, 184, 46, 0.65), 0 4px 12px rgba(245, 184, 46, 0.22)'
              : shape === 'underline'
                ? 'none'
                : isRoot
                  ? '0 4px 14px rgba(20, 17, 34, 0.14)'
                  : '0 1px 3px rgba(15, 23, 42, 0.06)',
      }}
      className={`group absolute top-0 left-0 w-max ${shapeClass} border-solid text-center leading-snug whitespace-pre-wrap break-words select-none ${
        isDragging
          ? 'transition-shadow duration-150'
          : 'transition-[transform,box-shadow] duration-150 ease-out'
      } ${
        isEditing ? 'cursor-text' : 'cursor-pointer'
      } ${
        isRoot
          ? 'max-w-[320px] px-7 py-2.5'
          : depth === 1
            ? 'max-w-[240px] px-5 py-2'
            : 'max-w-[220px] px-4 py-1.5'
      }`}
    >
      {isEditing ? (
        <div className="inline-grid items-center justify-items-center min-w-[48px]">
          <span
            aria-hidden="true"
            className="col-start-1 row-start-1 invisible whitespace-pre-wrap break-words px-0.5"
          >
            {draft.length > 0 ? `${draft} ` : ' '}
          </span>
          <textarea
            ref={textareaRef}
            aria-label={`Edit ${node.text}`}
            value={draft}
            rows={1}
            onChange={handleEditorChange}
            onKeyDown={handleEditorKeyDown}
            onBlur={commitDraft}
            onPointerDown={(e) => e.stopPropagation()}
            className="col-start-1 row-start-1 w-full h-full resize-none overflow-hidden bg-transparent text-center outline-none border-none p-0 m-0 leading-snug"
            style={{ color: textColor, fontSize: 'inherit', fontWeight: 'inherit' }}
          />
        </div>
      ) : (
        <span>{node.text}</span>
      )}

      {!isRoot && hasChildren && !isEditing && (
        <button
          type="button"
          aria-label={
            node.collapsed
              ? `Expand branch (${descendantCount} hidden)`
              : 'Collapse branch'
          }
          onPointerDown={(e) => e.stopPropagation()}
          onClick={handleCollapseClick}
          style={{
            borderColor,
            backgroundColor: node.collapsed ? borderColor : 'var(--surface-bg)',
            color: node.collapsed ? '#ffffff' : borderColor,
          }}
          className={`absolute ${
            side === 'down'
              ? '-bottom-3 left-1/2 -translate-x-1/2'
              : side === 'left'
                ? 'top-1/2 -translate-y-1/2 -left-3'
                : 'top-1/2 -translate-y-1/2 -right-3'
          } min-w-5 h-5 px-1 rounded-full border text-[11px] font-bold leading-none flex items-center justify-center shadow-xs transition-opacity cursor-pointer ${
            node.collapsed
              ? 'opacity-100'
              : 'opacity-0 group-hover:opacity-100 focus:opacity-100'
          }`}
        >
          {node.collapsed ? `+${descendantCount}` : '−'}
        </button>
      )}
    </div>
  );
}
