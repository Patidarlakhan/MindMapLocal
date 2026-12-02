# Mind Mapping Web Application — Architecture & Implementation Plan

> [!IMPORTANT]
> **Status:** Planning & Architecture Verification Complete — **Awaiting Explicit User Approval (Stage C)**.  
> No project files have been created or modified, and no dependencies have been installed.

---

## Step 1: Existing Environment Inspection

### Findings
Inspected `/Users/itaakash/Desktop/Lakhan/Tasks/MindMapLocal`:
- **Project state:** Empty greenfield workspace containing only `prompt.txt`. No `package.json`, `tsconfig.json`, `src/`, build config, or `.git` repository exists.
- **Local runtime detected:** Node.js `v26.7.0`, npm `11.19.0`.
- **Conclusion:** This is a **new application** built from scratch.

### Proposed Initial Project Structure
```text
MindMapLocal/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── styles/
│   │   ├── globals.css
│   │   └── themes.css
│   ├── types/
│   │   ├── mindmap.ts          # Core domain entities (MindMapDocument, MindMapNode, CrossLink)
│   │   ├── layout.ts           # Layout rects, algorithm config, connector geometry
│   │   └── theme.ts            # Theme tokens & branch color palettes
│   ├── store/
│   │   ├── useMindMapStore.ts  # Undoable document state + history middleware
│   │   ├── useUIStore.ts       # Ephemeral UI state (selection, editingId, viewport, modals)
│   │   └── selectors.ts        # Memoized derived selectors (descendants, visible nodes, breadcrumbs)
│   ├── engine/
│   │   ├── treeOps.ts          # Pure tree mutations (addChild, addSibling, reparent, deleteSubtree, reorder)
│   │   ├── layout/
│   │   │   ├── layoutEngine.ts # Dispatcher for layout modes
│   │   │   ├── mindMapLayout.ts# Balanced bidirectional tidy tree (left/right of root)
│   │   │   ├── logicChartLayout.ts # Right-only or left-only hierarchical tree
│   │   │   └── orgChartLayout.ts   # Top-down hierarchical tree
│   │   ├── edgeGeometry.ts     # Rounded-elbow & cubic Bezier SVG path builders
│   │   └── hitTest.ts          # Drop-target detection & subtree-cycle guard for drag-to-reparent
│   ├── hooks/
│   │   ├── useViewport.ts      # Pan, zoom-to-cursor, pinch, fit-to-screen, fullscreen
│   │   ├── useKeyboardShortcuts.ts # Mode-aware shortcut dispatcher (navigation vs editing vs modal)
│   │   ├── useNodeDrag.ts      # Reparenting drag + optional manual offset drag
│   │   └── useAutosave.ts      # Debounced IndexedDB persistence + unload flush
│   ├── services/
│   │   ├── storage/
│   │   │   ├── indexedDb.ts    # Multi-map persistence (documents + metadata index)
│   │   │   └── jsonIO.ts       # .mindmap.json import/export + schema migration
│   │   ├── export/
│   │   │   ├── svgGenerator.ts # Pure scene-graph -> standalone vector SVG
│   │   │   ├── pngExporter.ts  # SVG -> high-DPI Canvas -> PNG blob
│   │   │   ├── pdfExporter.ts  # SVG -> vector PDF (svg2pdf.js + jsPDF)
│   │   │   └── markdownExporter.ts # Tree traversal -> nested Markdown list
│   │   └── ai/
│   │       └── ideaSuggester.ts # Provider interface (local heuristic + optional LLM endpoint/BYOK)
│   └── components/
│       ├── layout/
│       │   ├── AppLayout.tsx
│       │   └── TopToolbar.tsx
│       ├── canvas/
│       │   ├── MindMapCanvas.tsx
│       │   ├── MindMapNode.tsx
│       │   ├── MindMapEdge.tsx
│       │   ├── CrossLinkLayer.tsx
│       │   └── DropIndicator.tsx
│       ├── controls/
│       │   ├── ContextToolbar.tsx
│       │   ├── CanvasControls.tsx
│       │   ├── MapsDrawer.tsx
│       │   ├── LayoutThemePopover.tsx
│       │   ├── NodeStylePopover.tsx
│       │   └── SearchPalette.tsx
│       └── dialogs/
│           ├── ExportDialog.tsx
│           └── SuggestIdeasPopover.tsx
└── tests/
    ├── unit/                   # Pure tests: treeOps, layoutEngine, history, markdown/svg export
    └── integration/            # Component & keyboard interaction tests (Vitest + Testing Library)
```

---

## Step 2: Technology Stack Evaluation

| Layer | Recommended | Why Suitable | Advantages | Disadvantages | MVP? | Alternatives |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Frontend Framework** | **React 19 + Vite** | Interactive client-side canvas app with zero SEO/SSR need on the editor view. | Sub-second HMR, zero SSR hydration mismatches with DOM text measurement, outputs static bundle deployable anywhere. | No built-in server routes; if an LLM API proxy or DB is added later, requires a separate API service or migrating to Next.js. | **Yes** | **Next.js (App Router)**: Better if backend API routes, auth, and PostgreSQL are needed in Phase 1; adds SSR complexity we must opt out of (`'use client'`) on the entire canvas anyway. |
| **Language** | **TypeScript (strict)** | Tree graphs, layout coordinates, undo patches, and export schemas require strict contracts. | Catches invalid node/parent references at compile time; self-documenting data model. | Slight upfront type boilerplate for store middleware. | **Yes** | JavaScript + JSDoc (weaker guarantees). |
| **Canvas & Graph Engine** | **Custom SVG + HTML Transform Viewport + Pure-TS Tree Layout Engine** *(see deep-dive below)* | Mind maps are **ordered trees** with dynamic text wrapping, bidirectional auto-layout, and drag-onto-node reparenting—not freeform wiring graphs. | Exact control over balanced bidirectional layout, rounded-elbow & tapered branch paths (matching reference UI), zero library layout fighting, deterministic vector SVG export. | Must implement pan/zoom, zoom-to-cursor, fit-to-view, and drop-target hit-testing (~250 LOC) ourselves. | **Yes** | **React Flow (`@xyflow/react`)**, **HTML5 Canvas / Konva**, **D3-zoom + D3-flextree**. |
| **State Management** | **Zustand** (with `immer` or clean structural updates) | Granular subscriptions per node (`useStore(s => s.doc.nodes[id])`) keep 60fps when dragging or editing one node. | Minimal boilerplate, easy separation of undoable `doc` slice vs ephemeral `ui` slice, works outside React (keyboard/autosave hooks). | Manual discipline needed to avoid re-rendering the entire tree when one node's text changes. | **Yes** | **Redux Toolkit** (more boilerplate), **Jotai** (great atomicity, harder snapshot undo/redo), **React Context** (poor performance on frequent updates). |
| **Styling** | **Tailwind CSS** + CSS Variables | Utility classes speed up floating toolbars/popovers; CSS variables power instant light/dark theme switching. | Tiny purged CSS, consistent spacing/radii, effortless dark mode (`[data-theme="dark"]`). | Dynamic per-branch colors still require inline styles or CSS custom properties (`--branch-color`). | **Yes** | CSS Modules, Styled Components (runtime CSS-in-JS overhead). |
| **Icons** | **Lucide React** (`lucide-react`) | Crisp 1.5px/2px stroke icons closely match the reference screenshot's toolbar and controls. | Tree-shakeable, lightweight, TypeScript-native. | Limited specialized diagramming icons (custom inline SVGs needed for layout previews). | **Yes** | Heroicons, Tabler Icons, Phosphor. |
| **Local Persistence** | **IndexedDB** (via lightweight `idb` wrapper) | Stores multiple full mind maps, thumbnails/metadata, and crash-safe autosaves beyond `localStorage`'s 5MB synchronous limit. | Asynchronous (non-blocking on main thread), large quota, structured object stores for map index vs map payload. | Async API requires hydration/loading state on boot and careful `pagehide`/`beforeunload` handling. | **Yes** (MVP Phase 10; in-memory until then) | `localStorage` (simpler, but blocks UI thread on serialization and caps at ~5MB), **Dexie.js** (richer query API, slightly larger). |
| **Backend** | **None for MVP** *(defer)* | Core product is local-first in the browser. | Zero hosting cost, instant offline-capable UX, lower complexity. | Cannot hide server-side LLM API keys for "Suggest ideas" or sync across devices without a backend. | **No** (Phase 11+ optional thin API) | Next.js Route Handlers, Hono / Express, Cloudflare Workers. |
| **Database** | **None for MVP** *(defer PostgreSQL)* | No user accounts or multi-device cloud sync required for MVP. | Avoids premature auth, schema migrations, and infra ops. | Local maps stay on one browser until export/sync is added. | **No** (Post-MVP) | PostgreSQL + Drizzle/Prisma, Supabase. |

### Deep-Dive: React Flow (`@xyflow/react`) vs. Custom SVG + HTML Canvas Engine

This is the single most consequential technical decision in the project:

1. **Why React Flow seems tempting:** It gives pan/zoom, dot-grid `<Background>`, `<Controls>`, node selection, and viewport culling out of the box.
2. **Where React Flow fights a professional mind map:**
   - **Freeform Graph vs. Ordered Tree:** React Flow treats nodes as independent `(x, y)` boxes connected by arbitrary edges. In a mind map, pressing `Tab` or `Enter` or wrapping text inside one node must **smoothly reflow siblings and ancestor subtrees** without overlapping. Using React Flow means disabling or fighting its internal drag/position assumptions whenever auto-layout runs, and syncing DOM node measurements back through React Flow's `ResizeObserver` -> state -> layout -> state double-render cycle.
   - **Drag-to-Reparent UX:** As shown in the screenshot (*"Drag a node onto another -> to move it"*), mind map dragging means **dropping onto a target node to attach as a child** (with live branch preview and target highlight), rather than dragging a node freely to empty space and leaving its edge stretched across the screen.
   - **Connector Aesthetics:** The reference UI uses thick-to-thin **rounded orthogonal elbow connectors** with color inheritance per L1 branch, and bidirectional left/right attachment points on the central root node. Custom SVG paths over known layout coordinates give pixel-exact control.
   - **Vector Export:** Exporting via React Flow requires capturing DOM (`html-to-image`), which relies on SVG `<foreignObject>` and suffers from missing web fonts, CORS errors, and Safari rasterization quirks—and **cannot produce clean, editable vector SVG/PDF**. With a custom layout engine that owns every node's `(x, y, width, height)` and style tokens, we can serialize **pure standalone vector SVG** directly from the scene graph.
3. **Recommendation:** **Build a focused Custom SVG + HTML Viewport Engine** (~250 LOC for pan/zoom/hit-test) paired with a **pure TypeScript Tree Layout Engine**.
   - *Note:* If you strongly prefer React Flow to accelerate initial pan/zoom/minimap scaffolding at the expense of heavier workarounds for reparenting and pure-SVG export, we can switch to `@xyflow/react` before Phase 2—this decision is flagged in **Architecture Verification** for your sign-off.

---

## Step 3: Architecture Design

### 1. High-Level Frontend Architecture

```mermaid
flowchart TB
    subgraph UI["UI Shell & Controls"]
        TT["TopToolbar (Maps, Undo/Redo, Layout & Theme, Export)"]
        CT["ContextToolbar (Child, Sibling, Edit, Link, Suggest)"]
        CC["CanvasControls (Zoom -, Reset, +, Fullscreen)"]
        DLG["Popovers & Dialogs (Export, Layout/Theme, Maps Drawer)"]
    end

    subgraph Canvas["Viewport & Rendering Layer"]
        VP["MindMapCanvas (Pan/Zoom Transform + Dot Grid)"]
        SVG["SVG Edge & Cross-Link Layer"]
        HTML["HTML Node Layer (Crisp Text + Inline Editor)"]
    end

    subgraph Controllers["Interaction Controllers"]
        KBD["Keyboard Shortcut Dispatcher (Mode-Aware)"]
        DRG["Drag & Reparent Controller"]
        OBS["ResizeObserver Size Cache"]
    end

    subgraph Core["State & Pure Domain Engine"]
        DOC["Document Store (Undoable Tree + Styles + Links)"]
        UIS["UI Store (Selection, EditingId, Viewport, Hover)"]
        TREE["treeOps (Pure Tree Mutations)"]
        LAY["Layout Engine (Balanced / Logic / Org)"]
    end

    subgraph Services["Persistence & Export Services"]
        IDB["IndexedDB Storage + Debounced Autosave"]
        EXP["Exporters (Pure SVG, PNG, PDF, Markdown, JSON)"]
        AI["Idea Suggester Service"]
    end

    UI --> DOC
    UI --> UIS
    KBD --> DOC
    KBD --> UIS
    DRG --> LAY
    DRG --> DOC
    OBS --> LAY
    DOC --> TREE
    DOC --> LAY
    LAY --> VP
    VP --> SVG
    VP --> HTML
    DOC --> IDB
    DOC --> EXP
    LAY --> EXP
    CT --> AI
```

### 2. Component & State Management Architecture
State is strictly split into **two stores** to guarantee clean undo/redo and high rendering performance:

1. **`useMindMapStore` (Undoable Document State + History):**
   - Holds `document: MindMapDocument` (`id`, `metadata`, `rootId`, `nodes`, `crossLinks`, `layout`, `theme`) and `history: { past: HistoryEntry[], future: HistoryEntry[] }`.
   - Every semantic mutation (`addChild`, `addSibling`, `renameNode`, `deleteSubtree`, `reparentNode`, `reorderSibling`, `updateNodeStyle`, `setLayout`, `setTheme`, `addCrossLink`) runs as a **single atomic transaction** that pushes the previous document snapshot (capped at e.g. 100 entries) onto `past` and clears `future`.
2. **`useUIStore` (Ephemeral / Non-Undoable State):**
   - `selectedNodeIds: string[]`, `primarySelectedId: string | null`
   - `editingNodeId: string | null`
   - `viewport: { x: number; y: number; zoom: number }`
   - `dragState: { draggingId: string; pointerWorld: Point; dropTargetId: string | null; dropSide?: 'left' | 'right' | 'child'; manualDragOffset?: Point } | null`
   - `linkingFromNodeId: string | null` (for the bottom toolbar `Link` action)
   - `activePopover: 'maps' | 'layout' | 'export' | 'search' | 'ai' | null`
   - `nodeSizes: Record<string, { width: number; height: number }>` (measured via `ResizeObserver`—kept out of undo history!).

### 3. Node, Edge, and Cross-Link Management
- **Tree Storage:** Normalized `Record<NodeId, MindMapNode>` where each node stores `parentId: string | null` and ordered `childrenIds: string[]`.
- **Derived Edges:** Parent-child tree edges are **derived directly** from `parentId -> childrenIds` during layout/render rather than stored redundantly. This eliminates orphaned edges or parent-child desync bugs.
- **Cross-Links (`CrossLink[]`):** Non-hierarchical associations (triggered via the bottom toolbar **Link** button) are stored separately as `{ id, sourceId, targetId, label?, style? }` and cleaned up automatically when either endpoint subtree is deleted.
- **Branch Color Inheritance:** Each Level-1 child of the root owns a `branchColor` (auto-assigned cyclically from the active theme's palette, or user-overridden). Descendants inherit their ancestor Level-1 node's color dynamically unless given a node-level override.

### 4. Canvas Rendering & Coordinate System
- **World Space vs. Screen Space:**
  - Layout engine assigns every visible node a world-space center/top-left `(x, y)` relative to the root at `(0, 0)`.
  - `MindMapCanvas` applies a single GPU-accelerated CSS transform on the world container:  
    `transform: translate3d(${vp.x}px, ${vp.y}px, 0) scale(${vp.zoom})` with `transform-origin: 0 0`.
  - **Dot-grid background:** Rendered via a CSS `radial-gradient` whose `background-position` and `background-size` scale proportionally with `(vp.x, vp.y, vp.zoom)` so the grid stays crisp at any zoom level without rendering thousands of DOM/SVG dots.
- **Two Synchronized Layers inside World Space:**
  1. **SVG Edge Layer** (`pointer-events: none` except on clickable cross-links): Renders curved/rounded-elbow SVG `<path>` elements behind nodes.
  2. **HTML Node Layer**: Renders `<MindMapNode />` components positioned via `transform: translate3d(x, y, 0)` for crisp subpixel typography, native text wrapping, `contenteditable`/input inline editing, and CSS accessibility (`aria-label`, focus rings).
- **Performance Scaling:**
  - Nodes subscribe individually by `id` (`useMindMapStore(s => s.doc.nodes[id])`).
  - Collapsed subtrees (`node.collapsed === true`) are excluded from layout and DOM rendering; a compact `+N` badge renders on the collapsed parent.
  - Above ~300 nodes, viewport culling skips rendering offscreen DOM/SVG nodes outside the expanded viewport bounding box.

### 5. Layout Engine
A pure deterministic pipeline:
```ts
computeLayout(
  doc: MindMapDocument,
  measuredSizes: Record<NodeId, Size>,
  config: LayoutConfig
): LayoutResult // { rects: Record<NodeId, Rect>, edges: ComputedEdge[], bounds: Rect }
```
- **Phase 1/MVP Default — Balanced Bidirectional Mind Map (matching reference screenshot):**
  - Root sits at `(0, 0)`.
  - Level-1 children split across **Right** and **Left** sides (either respecting explicit `node.side: 'left' | 'right' | 'auto'` or auto-balancing by subtree height/count).
  - Each side runs a **variable-height tidy tree** (bottom-up subtree height accumulation + top-down `y` centering), guaranteeing **zero overlapping nodes** even with multi-line text.
- **Additional Layouts (Phase 6+):**
  - **Right Logic Chart / Left Logic Chart:** All Level-1 branches flow purely rightward or leftward.
  - **Top-Down Org Chart:** Root at top, children spread horizontally beneath.
- **Manual Positioning Support:**
  - Every node supports an optional `manualOffset?: { dx: number; dy: number }` (or `pinnedPosition`) applied on top of auto-layout, plus a "Reset layout / Auto-align" action to snap all manual offsets back to clean auto-layout.
- **Connector Styles (`edgeGeometry.ts`):**
  - **Rounded Elbow (screenshot default):** Short horizontal stem -> smooth quadratic/arc 90° corner -> vertical trunk -> 90° corner -> horizontal lead-in to child, with thicker stroke (`3.5px`) on root-to-L1 and thinner stroke (`1.75px`) on deeper levels.
  - **Smooth Cubic Bezier:** Classic organic mind-map S-curves.

### 6. Keyboard Event Management
A centralized `useKeyboardShortcuts` hook evaluates events through a strict **priority gate**:
1. **Guard 1 (IME Composition):** If `e.isComposing || e.keyCode === 229`, ignore immediately (prevents breaking CJK/accented input).
2. **Guard 2 (Modal/Dialog Open):** Only `Escape` closes the active dialog/popover; all canvas shortcuts are paused.
3. **Guard 3 (Inline Node Editing Active):**
   - `Enter` (without `Shift`): Commit edit & exit edit mode (stay selected).
   - `Shift + Enter`: Insert newline inside node text.
   - `Escape`: Discard draft text & exit edit mode.
   - `Tab`: Commit edit & immediately create a child node and enter edit mode on it (optional ergonomic power-shortcut, or standard focus trap—clearly documented).
   - `Backspace`, `Delete`, `Space`, arrows, typing characters: Handled natively by the text input—**never intercepted** as node delete/navigation!
4. **Canvas / Navigation Mode (when a node is selected and not editing):**
   - `Tab`: Add child node & start inline editing.
   - `Enter`: Add sibling node (disabled/no-op on root, or creates child on root—we'll match the screenshot where `+ Sibling` is disabled on root, or make `Enter` on root optionally add a child with a clear rule).
   - `F2` or `Space`: Enter inline edit mode on selected node (plus **"Type to rename"** from the screenshot: pressing a printable single character with no modifier while a node is selected enters edit mode replacing or appending—let's make this configurable/predictable!).
   - `Delete` / `Backspace`: Delete selected node(s) (never deletes root).
   - `ArrowUp / ArrowDown / ArrowLeft / ArrowRight`: Spatial/tree navigation across siblings and parent/child.
   - `Cmd/Ctrl + Z`: Undo; `Cmd/Ctrl + Shift + Z` (and `Ctrl + Y` on Windows/Linux): Redo.
   - `Cmd/Ctrl + = / - / 0`: Zoom in / Zoom out / Fit-to-screen.
   - `Cmd/Ctrl + F`: Open Search Nodes palette.
   - `Escape`: Clear selection / cancel linking mode.

### 7. Undo / Redo Architecture
- **Pattern:** Structural-sharing **State Snapshot Stack** (`past: MindMapDocument[]`, `future: MindMapDocument[]`) on `useMindMapStore`.
- **Why snapshots over inverse-command classes:** Tree reparenting, subtree deletion (which also removes cross-links), and auto-balancing side flips touch multiple nodes simultaneously. Writing flawless inverse commands for every compound operation is error-prone; immutable document snapshots for a 10–1,000 node JSON object (~5–200KB, sharing unchanged node references via structural sharing) are 100% bug-free and trivial to test.
- **Coalescing:**
  - **Text editing:** Edits happen in a local draft inside `MindMapNode` and commit a **single** undo entry when blurred or `Enter` is pressed.
  - **Manual dragging:** Live drag preview updates `useUIStore.dragState` at 60fps; only `pointerup` commits **one** undo entry (`reparentNode` or `setManualOffset`).

### 8. Export Architecture
All exports run **100% client-side** with consistent fidelity across browsers:

| Format | Technical Approach | Why Best | Key Edge Cases Handled |
| :--- | :--- | :--- | :--- |
| **SVG** | **Pure Scene-Graph SVG Serializer (`svgGenerator.ts`)**: Computes bounding box from `LayoutResult`, emits standalone `<svg>` with background, `<path>` connectors, rounded `<rect>` / pill nodes, wrapped `<text><tspan>` lines using computed line breaks, and embedded CSS font-family. | Produces true **editable vector graphics** (Figma/Illustrator-ready) with zero `<foreignObject>` tainting or missing Tailwind classes. | Multi-line text wrapping (`canvas.measureText` or pre-measured DOM line wraps), XML character escaping, padding around bounds. |
| **PNG** | **SVG -> Offscreen `<canvas>` Rasterization (`pngExporter.ts`)**: Loads the generated pure SVG into an `Image` (Blob URL), draws onto a 2x/3x DPI `<canvas>`, exports `canvas.toBlob('image/png')`. | Avoids `html-to-image` Safari/CORS bugs; crisp Retina output at arbitrary scale (1x, 2x, 3x) with transparent or theme background option. | Ensure custom fonts are loaded (`document.fonts.ready`) and wait for `img.decode()` before `drawImage`. |
| **PDF** | **`jsPDF` + `svg2pdf.js` (`pdfExporter.ts`)**: Feeds the pure SVG DOM node into `svg2pdf.js` sized to fit landscape/portrait page or exact map aspect ratio. | Produces **vector PDF** (crisp zoomed text & selectable text, small file size) rather than a blurry raster screenshot inside PDF. | Auto-select landscape orientation when `width > height`; fallback to high-DPI PNG embed if an exotic font isn't registered. |
| **Markdown** | **Recursive DFS Traversal (`markdownExporter.ts`)**: Root as `# Heading`, L1 as `##` or `-` bullets, deeper levels as indented `- ` list items (preserving collapsed indicator or full subtree option). | Instant, pure function, deterministic, easily copyable to clipboard or downloaded as `.md`. | Escaping Markdown special chars if desired; handling left-then-right branch ordering cleanly. |

### 9. Persistence & Backend Architecture
- **Local Persistence (`indexedDb.ts`):**
  - Two IndexedDB object stores:
    1. `mapsMeta`: `{ id, title, updatedAt, createdAt, nodeCount, themeId }` (fast listing in the `Maps` drawer without loading every full graph).
    2. `mapsData`: `{ id, document: MindMapDocument }` (full payload).
  - **Autosave:** Subscribes to `useMindMapStore` document revisions; writes after a **500ms debounce**, plus flushes immediately on `visibilitychange` (hidden) and `beforeunload` best-effort.
  - **JSON Import/Export:** Downloads/uploads `.mindmap.json` with `schemaVersion` validation and migration runner.
- **Backend (Deferred / Optional):**
  - Not required for MVP.
  - **AI "Suggest ideas" (`ideaSuggester.ts`):** Designed behind an `IdeaSuggesterProvider` interface:
    - *MVP Option A (Zero-Backend):* Local smart template/prompt-expander + optional **User-supplied API Key (BYOK)** stored only in session/local storage calling OpenAI/Gemini directly, OR
    - *Post-MVP Option B:* Thin serverless/Next.js `/api/suggest` proxy endpoint so API keys remain server-side, plus PostgreSQL sync if multi-user cloud storage is requested later.

---

## Step 4: Data Model Design

### Core TypeScript Schema
```ts
export type NodeId = string;
export type LinkId = string;

export type LayoutType = 'mindmap' | 'logic-right' | 'logic-left' | 'org-chart';
export type ConnectorStyle = 'rounded-elbow' | 'bezier';
export type NodeShape = 'pill' | 'rounded-rect' | 'underline' | 'rectangle';
export type BranchSide = 'auto' | 'left' | 'right';

export interface NodeStyle {
  shape?: NodeShape;
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  textColor?: string;
  fontSize?: number;         // px, e.g., 16 for root, 14 for L1, 13 for L2+
  fontWeight?: 'normal' | 'medium' | 'semibold' | 'bold';
  fontStyle?: 'normal' | 'italic';
  textDecoration?: 'none' | 'underline';
}

export interface MindMapNode {
  id: NodeId;
  parentId: NodeId | null;   // null only for root
  childrenIds: NodeId[];     // ordered list of child IDs
  text: string;
  side?: BranchSide;         // meaningful for L1 children in 'mindmap' layout
  collapsed?: boolean;
  branchColor?: string;      // set on L1 nodes (or custom override); inherited by descendants
  style?: NodeStyle;
  manualOffset?: { dx: number; dy: number }; // optional manual nudge/position override
  note?: string;             // future-proof: collapsible rich note / URL attachment
  url?: string;              // future-proof: external hyperlink
  createdAt: string;
  updatedAt: string;
}

export interface CrossLink {
  id: LinkId;
  sourceId: NodeId;
  targetId: NodeId;
  label?: string;
  color?: string;
  dashed?: boolean;
}

export interface ViewportState {
  x: number;
  y: number;
  zoom: number;
}

export interface ThemeConfig {
  mode: 'light' | 'dark';
  paletteId: string;         // e.g., 'vibrant-default', 'pastel', 'monochrome'
  canvasBackground?: string;
  showDotGrid: boolean;
}

export interface LayoutConfig {
  type: LayoutType;
  connectorStyle: ConnectorStyle;
  horizontalGap: number;     // default e.g. 64
  verticalGap: number;       // default e.g. 20
}

export interface MindMapDocument {
  schemaVersion: 1;
  id: string;
  title: string;
  rootId: NodeId;
  nodes: Record<NodeId, MindMapNode>;
  crossLinks: CrossLink[];
  layout: LayoutConfig;
  theme: ThemeConfig;
  viewport: ViewportState;   // saved per map for reopen convenience (excluded from undo stack)
  createdAt: string;
  updatedAt: string;
}
```

### Sample Multi-Level JSON (Aligned with Reference Screenshot)
```json
{
  "schemaVersion": 1,
  "id": "map_onboarding_01",
  "title": "My central idea",
  "rootId": "n_root",
  "layout": {
    "type": "mindmap",
    "connectorStyle": "rounded-elbow",
    "horizontalGap": 68,
    "verticalGap": 22
  },
  "theme": {
    "mode": "light",
    "paletteId": "studio-vibrant",
    "showDotGrid": true
  },
  "viewport": { "x": 640, "y": 360, "zoom": 1 },
  "createdAt": "2026-12-02T06:30:00.000Z",
  "updatedAt": "2026-12-02T06:35:00.000Z",
  "nodes": {
    "n_root": {
      "id": "n_root",
      "parentId": null,
      "childrenIds": ["n_export", "n_tab", "n_dblclick", "n_drag"],
      "text": "My central idea",
      "style": {
        "shape": "pill",
        "backgroundColor": "#26145a",
        "borderColor": "#eab308",
        "borderWidth": 3,
        "textColor": "#ffffff",
        "fontSize": 18,
        "fontWeight": "bold"
      },
      "createdAt": "2026-12-02T06:30:00.000Z",
      "updatedAt": "2026-12-02T06:30:00.000Z"
    },
    "n_export": {
      "id": "n_export",
      "parentId": "n_root",
      "childrenIds": ["n_png", "n_svg", "n_pdf", "n_md"],
      "text": "Export",
      "side": "left",
      "branchColor": "#d97706",
      "style": { "shape": "pill", "fontSize": 15, "fontWeight": "semibold" },
      "createdAt": "2026-12-02T06:30:05.000Z",
      "updatedAt": "2026-12-02T06:30:05.000Z"
    },
    "n_png": {
      "id": "n_png",
      "parentId": "n_export",
      "childrenIds": [],
      "text": "PNG",
      "createdAt": "2026-12-02T06:30:10.000Z",
      "updatedAt": "2026-12-02T06:30:10.000Z"
    },
    "n_svg": {
      "id": "n_svg",
      "parentId": "n_export",
      "childrenIds": [],
      "text": "SVG",
      "createdAt": "2026-12-02T06:30:11.000Z",
      "updatedAt": "2026-12-02T06:30:11.000Z"
    },
    "n_pdf": {
      "id": "n_pdf",
      "parentId": "n_export",
      "childrenIds": [],
      "text": "PDF",
      "createdAt": "2026-12-02T06:30:12.000Z",
      "updatedAt": "2026-12-02T06:30:12.000Z"
    },
    "n_md": {
      "id": "n_md",
      "parentId": "n_export",
      "childrenIds": [],
      "text": "Markdown",
      "createdAt": "2026-12-02T06:30:13.000Z",
      "updatedAt": "2026-12-02T06:30:13.000Z"
    },
    "n_tab": {
      "id": "n_tab",
      "parentId": "n_root",
      "childrenIds": ["n_enter", "n_type"],
      "text": "Press Tab to add a branch",
      "side": "right",
      "branchColor": "#7c3aed",
      "style": { "shape": "pill", "fontSize": 15, "fontWeight": "semibold" },
      "createdAt": "2026-12-02T06:31:00.000Z",
      "updatedAt": "2026-12-02T06:31:00.000Z"
    },
    "n_enter": {
      "id": "n_enter",
      "parentId": "n_tab",
      "childrenIds": [],
      "text": "Enter adds a sibling",
      "createdAt": "2026-12-02T06:31:10.000Z",
      "updatedAt": "2026-12-02T06:31:10.000Z"
    },
    "n_type": {
      "id": "n_type",
      "parentId": "n_tab",
      "childrenIds": [],
      "text": "Type to rename",
      "createdAt": "2026-12-02T06:31:15.000Z",
      "updatedAt": "2026-12-02T06:31:15.000Z"
    },
    "n_dblclick": {
      "id": "n_dblclick",
      "parentId": "n_root",
      "childrenIds": [],
      "text": "Double-click to edit",
      "side": "right",
      "branchColor": "#db2777",
      "style": { "shape": "pill", "fontSize": 15, "fontWeight": "semibold" },
      "createdAt": "2026-12-02T06:32:00.000Z",
      "updatedAt": "2026-12-02T06:32:00.000Z"
    },
    "n_drag": {
      "id": "n_drag",
      "parentId": "n_root",
      "childrenIds": ["n_move"],
      "text": "Drag a node onto another",
      "side": "right",
      "branchColor": "#0d9488",
      "style": { "shape": "pill", "fontSize": 15, "fontWeight": "semibold" },
      "createdAt": "2026-12-02T06:33:00.000Z",
      "updatedAt": "2026-12-02T06:33:00.000Z"
    },
    "n_move": {
      "id": "n_move",
      "parentId": "n_drag",
      "childrenIds": [],
      "text": "to move it",
      "createdAt": "2026-12-02T06:33:10.000Z",
      "updatedAt": "2026-12-02T06:33:10.000Z"
    }
  },
  "crossLinks": [
    {
      "id": "link_01",
      "sourceId": "n_type",
      "targetId": "n_dblclick",
      "label": "also",
      "dashed": true
    }
  ]
}
```

---

## Step 5: UI/UX Architecture

### Reusable Component Responsibilities
| Component | Responsibility | Store / Event Interactions |
| :--- | :--- | :--- |
| **`AppLayout`** | Full-viewport flex shell (`100dvh`, `overflow: hidden`), mounts global keyboard hook and autosave hook, hosts theme CSS variables. | Reads `theme.mode`; renders `TopToolbar`, `MindMapCanvas`, floating bars, and modals. |
| **`TopToolbar`** | Dark top header matching reference UI: `Maps` drawer toggle, `Undo` / `Redo` buttons (with disabled states & tooltips), `Layout & theme` popover trigger, and prominent amber `Export` CTA. | Reads `history.past.length`, `history.future.length`; calls `undo()`, `redo()`, opens popovers. |
| **`MapsDrawer`** | Slide-over list of locally saved mind maps (`New Map`, `Rename`, `Duplicate`, `Delete`, `Import JSON`, `Export JSON`). | Reads IndexedDB metadata list; switches active map in `useMindMapStore`. |
| **`MindMapCanvas`** | Infinite pan/zoom surface with dot-grid background, wheel zoom-to-cursor, space/middle-click/background drag panning, click-empty-to-deselect, and SVG + HTML world layers. | Updates `useUIStore.viewport`; renders `MindMapEdge`, `CrossLinkLayer`, `MindMapNode`, `DropIndicator`. |
| **`MindMapNode`** | Renders pill/rounded-rect node with inherited branch color, selection ring, collapse/expand pill (`-` / `+N`), ResizeObserver size reporting, double-click inline `<textarea>` auto-sizing editor, and drag initiation. | Subscribes to single `nodes[id]`; dispatches `renameNode`, `toggleCollapse`, drag start. |
| **`MindMapEdge`** | Renders SVG `<path>` from parent anchor to child anchor using `rounded-elbow` or `bezier`, inheriting branch color and depth-scaled stroke width. | Pure presentational component driven by `LayoutResult`. |
| **`ContextToolbar`** | Bottom-left floating bar matching reference UI: `+ Child`, `+ Sibling` (disabled when root or no node selected), `Edit`, `Link` (toggles cross-link target picking mode), `Suggest ideas` (primary purple button), plus optional quick `Style` trigger when a node is selected. | Reads `primarySelectedId` & `isRoot`; triggers store actions or opens `SuggestIdeasPopover`. |
| **`CanvasControls`** | Bottom-right floating pill: `Zoom out (-)` , `Reset / Center`, `Zoom in (+)`, `Fit to screen / Fullscreen`. | Calls `useViewport` actions. |
| **`LayoutThemePopover`** | Switch layout type (`Mind Map`, `Right Tree`, `Left Tree`, `Org Chart`), connector curve (`Rounded Elbow`, `Bezier`), light/dark mode, and color palette presets, plus `Reset Manual Positions`. | Calls `setLayoutConfig`, `setThemeConfig`, `resetManualOffsets`. |
| **`ExportDialog`** | Tabbed preview & download dialog for **PNG** (1x/2x/3x scale, transparent/solid bg), **SVG** (pure vector), **PDF** (fit page / auto-orientation), and **Markdown** (copy or download `.md`), plus `.mindmap.json` backup. | Calls `svgGenerator`, `pngExporter`, `pdfExporter`, `markdownExporter`. |

### Core User Interaction Flows
1. **Creating a Mind Map:** User opens `Maps` drawer -> clicks **New Map** -> store initializes a fresh `MindMapDocument` with a centered root node (`"Central Idea"`) selected -> canvas fits/centers viewport -> typing immediately renames root.
2. **Adding a Child Node:** User selects a node -> presses `Tab` (or clicks `+ Child` in `ContextToolbar`) -> `addChild` creates a new node appended to `parent.childrenIds` (auto-assigning next palette color if parent is root and auto-balancing `side`) -> layout recalculates -> new node is selected and enters **inline edit mode** immediately with placeholder text selected.
3. **Adding a Sibling Node:** User selects any non-root node -> presses `Enter` (or clicks `+ Sibling`) -> `addSibling` inserts a new node immediately after the selected node in `parent.childrenIds` -> layout shifts lower siblings smoothly -> new node is selected & enters inline edit mode. (When root is selected, `+ Sibling` is disabled in the toolbar; pressing `Enter` on root either no-ops or opens edit—configurable, defaulting to no-op/edit-toggle so root never gets a second root).
4. **Editing a Node:** Double-clicking a node (or pressing `F2` / clicking `Edit` / typing while selected) activates an auto-growing borderless `<textarea>` inside `MindMapNode`. Pressing `Enter` (without `Shift`) or clicking outside commits a single `renameNode` undo entry and triggers `ResizeObserver` -> layout reflow. Pressing `Escape` reverts to the pre-edit string.
5. **Moving a Node:**
   - *Reparenting (default drag):* User drags a node >6px -> node becomes semi-transparent ghost following cursor -> `hitTest` finds the nearest valid non-descendant target node within snap radius -> target highlights and `DropIndicator` previews the new branch attachment -> on `pointerup`, `reparentNode(draggedId, newParentId, insertIndex)` executes atomically (guarded against cycles).
   - *Manual nudge (optional `Alt/Option + Drag` or Free-move toggle):* Updates `manualOffset: { dx, dy }` without changing parent.
6. **Exporting a Mind Map:** User clicks amber `Export` button -> `ExportDialog` opens with live SVG preview -> chooses format (PNG / SVG / PDF / Markdown) and options (DPI scale, background) -> clicks **Download** (or **Copy** for Markdown/PNG) -> exporter generates pure vector SVG or derived output cleanly without disturbing the live canvas viewport.

---

## Step 6: Development Roadmap

> [!NOTE]
> **Dependency Refinement Applied:** In the suggested phase list, Drag-and-Drop (Phase 5) preceded Automatic Layout (Phase 6). However, adding child/sibling nodes (Phase 3) and reparenting nodes (Phase 5) require deterministic positions from day one. Therefore, **basic deterministic horizontal tree layout** is introduced in **Phase 3**, **Full Multi-Layout Engine** is placed in **Phase 5** *before* **Drag-and-Drop Reparenting (Phase 6)**, ensuring drag-to-reparent snaps directly into real layout positions with zero throwaway code.

### Phase 1: Project Setup & Application Shell
- **Objective:** Scaffold the TypeScript + Vite + React + Tailwind + Lucide workspace with strict tooling and visual shell.
- **Features included:** Project config, CSS theme tokens (light/dark), `AppLayout`, static `TopToolbar`, `ContextToolbar`, `CanvasControls` placeholders, Vitest test runner setup.
- **Files/components affected:** `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `src/styles/*`, `src/components/layout/*`.
- **Dependencies:** None.
- **Implementation approach:** Initialize Vite React-TS template, install `lucide-react`, `zustand`, `immer`, `tailwindcss`, `vitest`, `@testing-library/react`, configure strict TS and CSS variables matching the screenshot palette.
- **Acceptance criteria:** `npm run dev` renders the full-height shell with dark top bar, dotted canvas background, and floating bottom toolbars; `npm run build` and `npm test` pass with zero errors.
- **Testing strategy:** Smoke render test for `AppLayout`; `tsc --noEmit` check.
- **Potential risks:** Tailwind v4 vs v3 config syntax differences—pin explicit version and verify build early.

### Phase 2: Canvas Viewport & Central Root Node
- **Objective:** Implement infinite pan/zoom canvas and render the central root node.
- **Features included:** Pan (background drag, middle-click, wheel/trackpad scroll), zoom-to-cursor (wheel/pinch), dot-grid parallax scaling, `useMindMapStore` seed document with central root node, `MindMapNode` basic render & selection state.
- **Files/components affected:** `src/types/mindmap.ts`, `src/store/useMindMapStore.ts`, `src/store/useUIStore.ts`, `src/hooks/useViewport.ts`, `src/components/canvas/MindMapCanvas.tsx`, `src/components/canvas/MindMapNode.tsx`.
- **Dependencies:** Phase 1.
- **Implementation approach:** World-space container transformed via `translate3d + scale`; store viewport in `useUIStore`; fit/center root on initial mount.
- **Acceptance criteria:** Central node renders centered with pill styling & gold ring; user can smoothly pan and zoom toward cursor while dot grid scales accurately; clicking canvas deselects node.
- **Testing strategy:** Unit tests for world-to-screen and screen-to-world coordinate math & zoom clamping (`0.15` to `3.0`).
- **Potential risks:** Trackpad pinch-to-zoom on macOS emits `wheel` with `ctrlKey: true`—must distinguish trackpad pan vs pinch-zoom cleanly.

### Phase 3: Tree Data Operations, Basic Layout & Curved Connectors
- **Objective:** Support hierarchical child/sibling creation, deletion, collapse/expand, and render branch-colored curved connectors.
- **Features included:** `treeOps` (`addChild`, `addSibling`, `deleteSubtree`, `toggleCollapse`), basic bidirectional mind-map layout, `MindMapEdge` with `rounded-elbow` SVG paths, L1 branch color inheritance.
- **Files/components affected:** `src/engine/treeOps.ts`, `src/engine/layout/mindMapLayout.ts`, `src/engine/edgeGeometry.ts`, `src/components/canvas/MindMapEdge.tsx`.
- **Dependencies:** Phase 2.
- **Implementation approach:** Measure node boxes with `ResizeObserver`; run pure layout function whenever `nodes` or `nodeSizes` change; derive SVG paths from parent-child anchors.
- **Acceptance criteria:** Adding children/siblings creates correctly indented, non-overlapping nodes across 3+ levels; deleting a node removes its entire subtree; collapsing hides descendants and shows count badge; branches inherit distinct colors.
- **Testing strategy:** Pure unit tests for `treeOps` (including root protection on delete/sibling) and layout non-overlap invariants.
- **Potential risks:** `ResizeObserver` feedback loops—mitigate by rounding measured pixels and ignoring sub-1px deltas.

### Phase 4: Inline Node Editing & Mode-Aware Keyboard Shortcuts
- **Objective:** Enable fast keyboard-first mind mapping without shortcut/editing conflicts.
- **Features included:** Double-click & `F2` / type-to-rename inline editing, multi-line auto-sizing `<textarea>`, `Enter` commit / `Shift+Enter` newline / `Escape` revert, `Tab` add child, `Enter` add sibling, `Delete`/`Backspace` delete node, Arrow-key tree navigation, Mac/Win modifier handling.
- **Files/components affected:** `src/hooks/useKeyboardShortcuts.ts`, `src/components/canvas/MindMapNode.tsx`.
- **Dependencies:** Phase 3.
- **Implementation approach:** Gate shortcuts by `editingNodeId`, active modal, and `e.isComposing`. Newly created nodes auto-focus and select placeholder text.
- **Acceptance criteria:** Full mind map can be built hands-on-keyboard (`Tab`, `Enter`, typing, arrows, `Backspace`) without a single accidental node deletion while typing text.
- **Testing strategy:** Integration tests with Testing Library simulating keystrokes in navigation mode, edit mode, and IME composition.
- **Potential risks:** Focus race condition between committing an edit on `Enter` and immediately pressing `Enter` again to add a sibling—ensure focus returns to canvas container on edit exit.

### Phase 5: Advanced Automatic Layout Engine & Connector Variants
- **Objective:** Expand layout engine to support multiple mind-map topologies, smooth animations, and manual positioning overrides.
- **Features included:** Balanced bidirectional mind map (explicit `left`/`right` + auto-balance), `logic-right`, `logic-left`, `org-chart`, `bezier` vs `rounded-elbow` connectors, optional `manualOffset` + "Reset layout", CSS position transitions on reflow.
- **Files/components affected:** `src/engine/layout/layoutEngine.ts`, `src/engine/layout/logicChartLayout.ts`, `src/engine/layout/orgChartLayout.ts`, `src/engine/edgeGeometry.ts`.
- **Dependencies:** Phase 3–4.
- **Implementation approach:** Strategy pattern dispatching by `layout.type`; smooth 180ms `transform` transitions disabled during active manual drag.
- **Acceptance criteria:** Switching between Mind Map, Logic Chart, and Org Chart reorganizes any multi-level map cleanly with zero overlapping nodes.
- **Testing strategy:** Snapshot/invariant unit tests for all 4 layouts verifying bounding-box separation for deep and asymmetric trees.
- **Potential risks:** Animating SVG `<path>` `d` attributes via CSS doesn't interpolate smoothly across browsers—disable edge transition or animate endpoints cleanly during drag.

### Phase 6: Drag-and-Drop Reparenting, Reordering & Cross-Links
- **Objective:** Implement intuitive drag-onto-node reparenting, sibling reordering, and cross-link connections.
- **Features included:** Drag node onto target node to reparent (with cycle prevention), drop above/below sibling to reorder, `Alt+Drag` for manual offset, `Link` mode from bottom toolbar to draw dashed cross-links between any two nodes.
- **Files/components affected:** `src/hooks/useNodeDrag.ts`, `src/engine/hitTest.ts`, `src/components/canvas/DropIndicator.tsx`, `src/components/canvas/CrossLinkLayer.tsx`.
- **Dependencies:** Phase 5.
- **Implementation approach:** Pointer capture with 6px drag threshold; spatial bounding-box hit-test excluding `draggedId` and its descendants; live ghost preview.
- **Acceptance criteria:** Dragging a node onto another reparents the whole subtree and updates its branch color; dragging onto self/descendant is rejected; `Link` creates and deletes cross-links cleanly.
- **Testing strategy:** Unit tests for cycle-detection (`isDescendant`) and hit-test priority; pointer-event integration tests for reparenting.
- **Potential risks:** Confusing reparent-drop vs manual-move—keep reparenting as primary drag (matching screenshot *"Drag a node onto another to move it"*) and `Alt+Drag` (or empty-space drop if enabled) for manual nudge.

### Phase 7: Undo / Redo History Architecture
- **Objective:** Guarantee reliable, multi-step undo/redo across all semantic mutations without UI state pollution.
- **Features included:** `past`/`future` snapshot stack (max 100 steps), `undo()` / `redo()`, `Cmd/Ctrl+Z` & `Cmd/Ctrl+Shift+Z` / `Ctrl+Y`, top toolbar button states, history clearing on map switch.
- **Files/components affected:** `src/store/useMindMapStore.ts`, `src/components/layout/TopToolbar.tsx`, `src/hooks/useKeyboardShortcuts.ts`.
- **Dependencies:** Phase 4–6.
- **Implementation approach:** Centralize `commitMutation(recipe)` wrapper in `useMindMapStore` so no mutation can bypass history; keep pan/zoom/selection/editing draft outside `commitMutation`.
- **Acceptance criteria:** Undoing `rename`, `addChild`, `deleteSubtree` (restoring cross-links too), `reparent`, and `layout change` restores exact prior tree & connectors; panning/zooming never creates undo steps.
- **Testing strategy:** Unit tests exercising sequences of 20+ mixed mutations + undo/redo + branch truncation on new edit after undo.
- **Potential risks:** Large history memory footprint if maps have hundreds of nodes—cap stack at 100 entries and keep `viewport` out of history snapshots.

### Phase 8: Toolbars, Canvas Controls & Node Styling
- **Objective:** Wire up all Top Toolbar, Bottom Context Toolbar, Canvas Controls, and Node Styling customization controls.
- **Features included:** Full `ContextToolbar` (`+ Child`, `+ Sibling`, `Edit`, `Link`, `Suggest ideas` placeholder), `CanvasControls` (`-`, `100% / Reset`, `+`, `Fit to screen`, `Fullscreen`), `LayoutThemePopover`, `NodeStylePopover` (shapes, font size, bold/italic, custom fill/border/text color).
- **Files/components affected:** `src/components/controls/*`, `src/components/layout/TopToolbar.tsx`.
- **Dependencies:** Phase 5–7.
- **Implementation approach:** Bind controls to `useMindMapStore` & `useViewport`; compute `fitToScreen` bounding box from `LayoutResult` with 48px padding.
- **Acceptance criteria:** Every button in top, bottom-left, and bottom-right bars performs its exact action with proper disabled states (e.g., `+ Sibling` disabled on root; `Undo` disabled when stack empty).
- **Testing strategy:** Component tests for toolbar enabled/disabled states and `fitToScreen` math.
- **Potential risks:** Fullscreen API differences (`document.fullscreenElement` / Escape key exits fullscreen natively)—sync state via `fullscreenchange` event listener.

### Phase 9: Multi-Format Export (PNG, SVG, PDF, Markdown)
- **Objective:** Deliver crisp, reliable client-side exports matching the visual canvas.
- **Features included:** `ExportDialog` with live preview, `svgGenerator`, `pngExporter` (1x/2x/3x DPI), `pdfExporter` (vector PDF), `markdownExporter` (copy/download).
- **Files/components affected:** `src/services/export/*`, `src/components/dialogs/ExportDialog.tsx`.
- **Dependencies:** Phase 5, Phase 8.
- **Implementation approach:** Build pure SVG scene-graph serializer using `LayoutResult` + node styles; derive PNG (via Canvas) and PDF (via `jsPDF` + `svg2pdf.js`) from that SVG; traverse tree DFS for Markdown.
- **Acceptance criteria:** Exported SVG opens cleanly as editable vectors; PNG is sharp at 2x DPI with all text legible; PDF fits map cleanly; Markdown reflects exact hierarchy.
- **Testing strategy:** Unit tests for `svgGenerator` XML validity & escaping and `markdownExporter` output; manual visual verification of PNG/PDF in browser.
- **Potential risks:** Line-wrapping mismatch between DOM `<MindMapNode>` and standalone `<svg>` `<text>`—solve by reading exact wrapped lines or using consistent canvas `measureText` wrapping logic shared with node max-width.

### Phase 10: Local Persistence, Autosave & Multi-Map Management
- **Objective:** Persist maps locally across browser reloads with zero data loss and support multiple maps + JSON import/export.
- **Features included:** IndexedDB store (`idb`), debounced autosave (500ms + `visibilitychange`), `MapsDrawer` (create, switch, rename, duplicate, delete maps), `.mindmap.json` import/export with `schemaVersion` validation.
- **Files/components affected:** `src/services/storage/*`, `src/hooks/useAutosave.ts`, `src/components/controls/MapsDrawer.tsx`.
- **Dependencies:** Phase 7–9.
- **Implementation approach:** Load last active map on startup (or seed starter tutorial map mirroring the screenshot on first visit); show subtle "Saved" status indicator.
- **Acceptance criteria:** Refreshing browser mid-edit restores exact map; switching maps preserves each map's history/state cleanly; malformed JSON import shows friendly validation error without corrupting state.
- **Testing strategy:** Unit tests for JSON validator/migrator; integration tests with `fake-indexeddb`.
- **Potential risks:** Two open tabs editing the same map ID overwriting each other—mitigate via `BroadcastChannel` conflict notice or per-tab save guard.

### Phase 11: Themes, Search, Polish & AI Idea Suggestions
- **Objective:** Complete dark/light themes, node search, accessibility polish, and AI "Suggest ideas" integration.
- **Features included:** Light & dark themes + multiple branch color palettes, `Cmd/Ctrl+F` Search Nodes palette (highlights matches & pans viewport to selected match), multi-node selection (`Shift+Click` / marquee) for bulk delete/style, `SuggestIdeasPopover` (local brainstorming prompts + optional BYOK LLM provider or backend proxy).
- **Files/components affected:** `src/styles/themes.css`, `src/components/controls/SearchPalette.tsx`, `src/services/ai/ideaSuggester.ts`, `src/components/dialogs/SuggestIdeasPopover.tsx`.
- **Dependencies:** Phase 10.
- **Implementation approach:** Semantic CSS variables for themes; `IdeaSuggesterProvider` abstraction returning 3–5 candidate child node labels that users can accept individually or all at once into the undoable tree.
- **Acceptance criteria:** Theme toggle updates canvas, nodes, connectors, and export defaults instantaneously; search finds and centers nodes; AI suggestion inserts accepted branches as one undoable action.
- **Testing strategy:** Unit tests for search ranking & AI response parsing; keyboard accessibility audit.
- **Potential risks:** Exposing API keys in frontend if using BYOK—clearly label local-only key storage or swap in a thin backend proxy endpoint.

---

## Step 7 (Mandatory Gate): Architecture Verification

Acting as an independent senior engineer reviewing this design across all 10 verification criteria:

| # | Verification Area | Verdict | Critical Findings & Mitigations |
| :--- | :--- | :--- | :--- |
| 1 | **Tech stack appropriateness** | **Pass with Trade-off** | Vite + React + Zustand + Custom SVG/HTML Viewport is leaner and better tailored to mind maps than React Flow, **provided** we keep viewport + drag logic tightly scoped (~300 LOC). If rapid scaffolding via an existing graph library is preferred over custom pan/zoom, React Flow remains viable—worth confirming before Phase 2. |
| 2 | **Nested branches in data model** | **Pass** | Normalized `nodes: Record<NodeId, MindMapNode>` with `parentId` + `childrenIds` supports arbitrary nesting depth without recursion limits during state updates. |
| 3 | **Node relationships** | **Pass** | Deriving hierarchical edges from `parentId -> childrenIds` prevents orphan edges. `CrossLink[]` handles non-tree links cleanly. **Improvement added:** enforce a `validateTreeIntegrity` invariant helper in tests to verify zero cycles and bidirectional `parentId <-> childrenIds` symmetry. |
| 4 | **Undo/Redo reliability** | **Pass with Caution** | **Risk identified:** If `viewport` or `nodeSizes` lived inside `MindMapDocument` in undo snapshots, panning or window resizing would corrupt undo history. **Fix applied:** `viewport` is synced to `useUIStore` for live interaction (only saved to IndexedDB metadata/document on persist) and `nodeSizes` stays strictly in `useUIStore`. Also ensure `Rename` commits only on edit-end, not per keystroke. |
| 5 | **Keyboard vs text editing conflicts** | **Pass** | Mode-gated dispatcher (`editingNodeId`, `activePopover`, `e.isComposing`) prevents `Backspace`/`Delete` from deleting nodes while typing. **Edge case identified:** The screenshot mentions *"Type to rename"*. If a user accidentally hits `Space` or a letter while panning, accidental overwrite could feel jarring—mitigate by allowing undo (`Cmd+Z`) and optionally gating type-to-rename to single printable keys when canvas has focus and no modifier is pressed. |
| 6 | **Canvas performance scaling** | **Pass up to ~1,000 nodes** | Per-node Zustand selectors + collapsed subtree pruning keep typical maps (20–300 nodes) at 60fps. **Gap identified:** For 1,000+ expanded nodes, DOM `ResizeObserver` + layout recalculation on every keystroke could lag. **Mitigation:** Memoize subtree sizes and only re-run layout on `nodeSizes` changes for the affected branch or via `requestAnimationFrame` batching, plus add viewport culling in Phase 5/11. |
| 7 | **Export feasibility** | **Pass (High Confidence)** | Pure scene-graph SVG generation avoids the classic `html-to-image` `<foreignObject>` font/CORS failures. **Gap identified:** Text line-wrapping in pure `<svg>` `<text>` can drift slightly from CSS flexbox wrapping in HTML nodes. **Mitigation:** Either read exact line breaks from DOM `Range`rects during export OR use deterministic Canvas `measureText` word-wrapping for both node max-width sizing and SVG `<tspan>` generation. |
| 8 | **Future feature extensibility** | **Pass** | `schemaVersion`, `note`, `url`, `CrossLink[]`, `manualOffset`, and `IdeaSuggesterProvider` allow notes, attachments, cloud sync, and real LLM backends without breaking the core schema. |
| 9 | **Unnecessary complexity check** | **Pass** | Deferring PostgreSQL, Auth, and a dedicated Backend Server keeps MVP 100% focused on the core interactive canvas experience. No CRDT/collaboration engine is added prematurely. |
| 10 | **Phase dependencies** | **Fixed** | Reordered **Layout Engine (Phase 5)** ahead of **Drag-and-Drop Reparenting (Phase 6)** and introduced minimal tree placement in **Phase 3** so no phase builds throwaway positioning code. |

### Open Decisions Requiring Your Confirmation Before Implementation
1. **Canvas Engine:** Confirm **Custom SVG + HTML Viewport + Pure-TS Layout Engine** *(recommended for best mind-map UX & pure vector SVG export)* vs. **React Flow (`@xyflow/react`)**.
2. **App Shell:** Confirm **Vite + React 19 SPA** *(recommended for local-first MVP)* vs. **Next.js App Router** *(preferable only if you plan to add server-side API routes / PostgreSQL in early phases)*.
3. **"Suggest Ideas" Strategy for MVP:** Confirm starting with a **Provider interface + smart local placeholder / optional user-supplied API key (BYOK)** in Phase 11, deferring backend proxy/PostgreSQL until post-MVP.
