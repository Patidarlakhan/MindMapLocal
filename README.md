# MindMap Studio

An interactive, local-first mind mapping web application built with React, TypeScript, Zustand, and a custom SVG + HTML canvas engine.

## Features

- **Interactive Canvas & Navigation:** Infinite pan/zoom stage with cursor-centered zoom, parallax dot grid, `Fit to screen`, `Fullscreen`, and viewport culling for large maps (>150 nodes).
- **Multiple Layouts & Connectors:** Switch between **Mind Map** (balanced bidirectional), **Right Tree**, **Left Tree**, and **Org Chart** topologies with **Rounded Elbow** or **Smooth Curve (Bezier)** connectors.
- **Fast Node Editing & Keyboard Shortcuts:**
  - `Tab`: Add child node and start editing
  - `Enter`: Add sibling node (or commit text when editing; `Shift + Enter` for newline)
  - `Double-click` / `F2` / `Space` / start typing: Inline auto-sizing editor
  - `Escape`: Cancel edit, close active dialog, or clear selection
  - `Delete` / `Backspace`: Delete selected node(s) or cross-link
  - `Arrow keys`: Navigate across branches, parents, children, and siblings
  - `Cmd/Ctrl + Z` & `Cmd/Ctrl + Shift + Z` (or `Ctrl + Y`): Undo / Redo (up to 100 steps)
  - `Cmd/Ctrl + F`: Search nodes and jump directly to matches (auto-expands collapsed branches)
  - `Cmd/Ctrl + = / - / 0`: Zoom in / Zoom out / Fit to screen
- **Drag-and-Drop & Cross-Links:** Drag a node onto another to reparent (with cycle prevention), drop between siblings to reorder, `Alt + Drag` for manual offset positioning, and create dashed cross-links via the **Link** tool.
- **Themes & Node Styling:** Light/Dark modes, 4 branch color palettes, node shapes (`pill`, `rounded-rect`, `rectangle`, `underline`), font sizes, Bold/Italic/Underline formatting, custom fill/border colors, and `Shift + Click` multi-selection for bulk edits.
- **Multi-Format Export:** Export client-side to **PNG** (`1x`/`2x`/`3x`), editable vector **SVG**, vector **PDF**, **Markdown**, and `.mindmap.json`.
- **Local Persistence & Multi-Map Management:** IndexedDB storage with 500ms debounced autosave, starter tutorial map on first visit, and a **Maps** drawer to create, switch, duplicate, import, export, and delete maps.
- **Suggest Ideas:** Context-aware offline idea suggestions (`LocalSmartSuggester`) with an optional session-only OpenAI API key (BYOK) mode.

## Tech Stack

- **UI & Build:** React 19, TypeScript (strict), Vite, Tailwind CSS v4, Lucide React
- **State:** Zustand + Immer
- **Storage & Export:** `idb` (IndexedDB), pure scene-graph SVG generator, Canvas PNG rasterizer, `jsPDF` + `svg2pdf.js`
- **Testing:** Vitest, Testing Library (`jsdom`), `fake-indexeddb`

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run typechecking
npm run typecheck

# Run test suite
npm test

# Build for production
npm run build
```

## Project Structure

```text
src/
├── components/
│   ├── canvas/       # MindMapCanvas, MindMapNode, MindMapEdge, CrossLinkLayer, DropIndicator
│   ├── controls/     # ContextToolbar, CanvasControls, MapsDrawer, LayoutThemePopover, NodeStylePopover, SearchPalette
│   ├── dialogs/      # ExportDialog, SuggestIdeasPopover
│   └── layout/       # AppLayout, TopToolbar
├── engine/
│   ├── layout/       # layoutEngine, mindMapLayout, logicChartLayout, orgChartLayout, layoutShared
│   ├── edgeGeometry.ts
│   ├── hitTest.ts
│   ├── navigation.ts
│   ├── searchNodes.ts
│   ├── treeOps.ts
│   └── viewportMath.ts
├── hooks/            # useAutosave, useKeyboardShortcuts, useNodeDrag, useViewport
├── services/
│   ├── ai/           # ideaSuggester
│   ├── export/       # svgGenerator, pngExporter, pdfExporter, markdownExporter, download
│   └── storage/      # indexedDb, jsonIO
├── store/            # useMindMapStore, useUIStore, starterMap
├── styles/           # globals.css, themes.css
└── types/            # mindmap.ts, layout.ts, theme.ts
tests/
└── unit/             # Unit and integration suites across all modules
```

