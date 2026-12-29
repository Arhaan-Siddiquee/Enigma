# Feature matrix

All 90 targets are tracked below. Status is conservative. No row has passed every acceptance condition. Each has at least a partial implementation. A related unit check or browser exercise covers only part of a row. See [verification](TESTING.md) for exact assertions. A dash means no targeted evidence. Local means the view or output is user-specific.

| ID | Feature | Status | Source | Unit | Browser | Multiplayer | Remaining limitation |
|---:|---|---|---|---|---|---|---|
| 1 | Infinite canvas | Partially implemented | [Canvas.tsx](../studio/Canvas.tsx) | Related | Exercised | Local | No world tiling or precision beyond ±1M |
| 2 | Hand tool | Partially implemented | [Canvas.tsx](../studio/Canvas.tsx) | — | Exercised | Local | Trackpad behavior depends on wheel deltas |
| 3 | Advanced zoom | Partially implemented | [Canvas.tsx](../studio/Canvas.tsx) | — | Exercised | Local | Pinch via Ctrl wheel, no gesture testing on physical trackpads |
| 4 | Smart snapping | Partially implemented | [model.ts](../studio/model.ts), [Canvas.tsx](../studio/Canvas.tsx) | Related | — | Unverified | Equal spacing is manual |
| 5 | Distance indicators | Partially implemented | [Canvas.tsx](../studio/Canvas.tsx) | — | — | Local | Alt shows origin differences, not nearest edge distances |
| 6 | Rulers and guides | Partially implemented | [Canvas.tsx](../studio/Canvas.tsx) | — | Exercised | Unverified | Remove by dragging back to ruler |
| 7 | Grid system | Partially implemented | [Scene.tsx](../studio/Scene.tsx), [Inspector.tsx](../studio/Inspector.tsx) | — | — | Unverified | First square grid drives snapping |
| 8 | Pixel snapping | Partially implemented | [Canvas.tsx](../studio/Canvas.tsx), [Inspector.tsx](../studio/Inspector.tsx) | — | — | Unverified | No separate high zoom toggle |
| 9 | Canvas minimap | Partially implemented | [Canvas.tsx](../studio/Canvas.tsx) | — | Exercised | Local | Root bounds only |
| 10 | Focus mode | Partially implemented | [Studio.tsx](../studio/Studio.tsx), [Canvas.tsx](../studio/Canvas.tsx) | — | Exercised | Local | Fullscreen is a separate command |
| 11 | Frame tool | Partially implemented | [Canvas.tsx](../studio/Canvas.tsx), [Inspector.tsx](../studio/Inspector.tsx) | — | Exercised | Unverified | Rotated drop targets use bounds |
| 12 | Device presets | Partially implemented | [model.ts](../studio/model.ts), [Inspector.tsx](../studio/Inspector.tsx) | — | Exercised | Unverified | Use W and H for custom sizes |
| 13 | Nested frames | Partially implemented | [model.ts](../studio/model.ts), [Canvas.tsx](../studio/Canvas.tsx) | Related | Exercised | Unverified | Capped at 64 levels, rotated reparenting may alter angle |
| 14 | Auto layout | Partially implemented | [layout.ts](../studio/layout.ts), [Inspector.tsx](../studio/Inspector.tsx) | Related | Exercised | Unverified | No baseline alignment or deep convergence guarantee |
| 15 | Responsive constraints | Partially implemented | [layout.ts](../studio/layout.ts) | Related | — | Unverified | No overlay for visualizing constraints |
| 16 | Hug contents | Partially implemented | [layout.ts](../studio/layout.ts) | Related | — | Unverified | Text metrics depend on font availability |
| 17 | Fill container | Partially implemented | [layout.ts](../studio/layout.ts) | Related | — | Unverified | Equal shares only |
| 18 | Padding and gap | Partially implemented | [layout.ts](../studio/layout.ts), [Canvas.tsx](../studio/Canvas.tsx) | Related | — | Unverified | Only primary gap has a canvas handle |
| 19 | Layout wrapping | Partially implemented | [layout.ts](../studio/layout.ts) | — | — | Unverified | No per-child min or max |
| 20 | Live responsive preview | Partially implemented | [Preview.tsx](../studio/Preview.tsx) | — | — | Local | Transient preview widths |
| 21 | Pen tool | Partially implemented | [Canvas.tsx](../studio/Canvas.tsx), [geometry.ts](../studio/geometry.ts) | Related | — | Unverified | Cannot continue a committed path |
| 22 | Bézier curves | Partially implemented | [Canvas.tsx](../studio/Canvas.tsx), [geometry.ts](../studio/geometry.ts) | Related | — | Unverified | Handles only on point paths |
| 23 | Node editing | Partially implemented | [Canvas.tsx](../studio/Canvas.tsx), [Inspector.tsx](../studio/Inspector.tsx) | — | — | Unverified | No multiselect, split or join |
| 24 | Boolean operations | Partially implemented | [geometry.ts](../studio/geometry.ts), [Inspector.tsx](../studio/Inspector.tsx) | — | Exercised | Unverified | Flattened paths, union tested |
| 25 | Shape builder | Partially implemented | [Inspector.tsx](../studio/Inspector.tsx) | — | Exercised | Unverified | Two closed sibling shapes only, flattened result |
| 26 | Advanced shapes | Partially implemented | [geometry.ts](../studio/geometry.ts), [Inspector.tsx](../studio/Inspector.tsx) | Related | — | Unverified | No rounded polygons |
| 27 | Independent corner radius | Partially implemented | [geometry.ts](../studio/geometry.ts), [Canvas.tsx](../studio/Canvas.tsx) | — | — | Unverified | Shared handle and numeric corner edits |
| 28 | Corner smoothing | Partially implemented | [geometry.ts](../studio/geometry.ts) | — | — | Unverified | Cubic approximation |
| 29 | Vector eraser | Partially implemented | [Canvas.tsx](../studio/Canvas.tsx), [geometry.ts](../studio/geometry.ts) | — | — | Unverified | Single subtraction per click on filled paths |
| 30 | Image vectorization | Partially implemented | [media.ts](../studio/media.ts), [trace.worker.ts](../studio/trace.worker.ts) | — | — | Unverified | Quantized scan lines, no curve fitting |
| 31 | Drag and drop layers | Partially implemented | [Layers.tsx](../studio/Layers.tsx), [model.ts](../studio/model.ts) | Related | — | Unverified | Drop zones share a row |
| 32 | Layer renaming | Partially implemented | [Layers.tsx](../studio/Layers.tsx), [useEditor.ts](../studio/useEditor.ts) | — | — | Unverified | Double click or F2, numbered batch |
| 33 | Layer visibility | Partially implemented | [Layers.tsx](../studio/Layers.tsx) | — | — | Unverified | No solo mode |
| 34 | Layer locking | Partially implemented | [Layers.tsx](../studio/Layers.tsx), [useEditor.ts](../studio/useEditor.ts) | — | — | Unverified | Some hierarchy and multi-layer commands need stronger lock checks |
| 35 | Group and ungroup | Partially implemented | [useEditor.ts](../studio/useEditor.ts), [model.ts](../studio/model.ts) | Related | — | Unverified | Rotated group ungrouping does not preserve angle |
| 36 | Layer tree | Partially implemented | [Layers.tsx](../studio/Layers.tsx) | — | Exercised | Unverified | Windowed rows, deep trees need more testing |
| 37 | Layer search | Partially implemented | [Layers.tsx](../studio/Layers.tsx) | — | — | Unverified | One filter at a time |
| 38 | Multiple pages | Partially implemented | [Layers.tsx](../studio/Layers.tsx), [useEditor.ts](../studio/useEditor.ts) | — | Exercised | Unverified | Duplicate, select, reload tested |
| 39 | Masking | Partially implemented | [Scene.tsx](../studio/Scene.tsx), [Inspector.tsx](../studio/Inspector.tsx) | — | — | Unverified | Vector child masks only |
| 40 | Sections | Partially implemented | [Canvas.tsx](../studio/Canvas.tsx), [Layers.tsx](../studio/Layers.tsx) | — | — | Unverified | Focus through zoom to selection |
| 41 | Advanced color picker | Partially implemented | [Controls.tsx](../studio/Controls.tsx), [Inspector.tsx](../studio/Inspector.tsx) | — | — | Unverified | Browser-supported CSS input, no HSV or saved palettes |
| 42 | Gradient editor | Partially implemented | [Scene.tsx](../studio/Scene.tsx), [geometry.ts](../studio/geometry.ts) | — | — | Unverified | Mesh and angular paints sampled at 128 px |
| 43 | Multiple fills | Partially implemented | [Scene.tsx](../studio/Scene.tsx), [Inspector.tsx](../studio/Inspector.tsx) | — | — | Unverified | Additional solid fills only |
| 44 | Drop shadows | Partially implemented | [Scene.tsx](../studio/Scene.tsx), [Inspector.tsx](../studio/Inspector.tsx) | — | — | Unverified | SVG filter bounds can clip large effects |
| 45 | Inner shadows | Partially implemented | [Scene.tsx](../studio/Scene.tsx), [Inspector.tsx](../studio/Inspector.tsx) | — | — | Unverified | Needs pixel reference comparison |
| 46 | Background blur | Partially implemented | [Scene.tsx](../studio/Scene.tsx) | — | — | Unverified | Browser preview, omitted from export |
| 47 | Layer blur | Partially implemented | [Scene.tsx](../studio/Scene.tsx) | — | — | Unverified | Export depends on SVG filter support |
| 48 | Blend modes | Partially implemented | [Scene.tsx](../studio/Scene.tsx) | — | — | Unverified | Depends on browser compositing |
| 49 | Advanced strokes | Partially implemented | [Scene.tsx](../studio/Scene.tsx), [Inspector.tsx](../studio/Inspector.tsx) | — | — | Unverified | Center only, no variable widths |
| 50 | Mesh gradients | Partially implemented | [geometry.ts](../studio/geometry.ts), [Canvas.tsx](../studio/Canvas.tsx) | — | — | Unverified | Inverse distance field without adjustable radii |
| 51 | Google Fonts | Partially implemented | [media.ts](../studio/media.ts) | — | — | Unverified | Curated list, requires network |
| 52 | Custom font upload | Partially implemented | [media.ts](../studio/media.ts) | — | — | Unverified | Session only, no redistribution |
| 53 | Advanced typography | Partially implemented | [Scene.tsx](../studio/Scene.tsx), [Inspector.tsx](../studio/Inspector.tsx) | — | — | Unverified | No OpenType feature UI |
| 54 | Rich text | Partially implemented | [Inspector.tsx](../studio/Inspector.tsx), [Scene.tsx](../studio/Scene.tsx) | — | — | Unverified | Single-line runs, editing text resets runs |
| 55 | Text resizing | Partially implemented | [layout.ts](../studio/layout.ts), [Scene.tsx](../studio/Scene.tsx) | — | Exercised | Unverified | Approximate sizing, no hyphenation |
| 56 | Text on path | Partially implemented | [Scene.tsx](../studio/Scene.tsx), [Inspector.tsx](../studio/Inspector.tsx) | — | — | Unverified | Basic local geometry only |
| 57 | Image cropping | Partially implemented | [media.ts](../studio/media.ts), [Scene.tsx](../studio/Scene.tsx) | — | — | Unverified | Original is resized on import |
| 58 | Image adjustments | Partially implemented | [Scene.tsx](../studio/Scene.tsx) | — | — | Unverified | CSS filters, no selective highlights or shadows |
| 59 | Background removal | Partially implemented | [media.ts](../studio/media.ts) | — | — | Unverified | Portrait model requires browser download, unverified |
| 60 | Eyedropper | Partially implemented | [Studio.tsx](../studio/Studio.tsx), [Canvas.tsx](../studio/Canvas.tsx) | — | — | Local | Fallback reads base fill only |
| 61 | Reusable components | Partially implemented | [useEditor.ts](../studio/useEditor.ts), [layout.ts](../studio/layout.ts) | — | Exercised | Unverified | Structural changes do not regenerate instance trees |
| 62 | Component instances | Partially implemented | [layout.ts](../studio/layout.ts), [useEditor.ts](../studio/useEditor.ts) | — | Exercised | Unverified | Swap works best on single layers |
| 63 | Component variants | Partially implemented | [Inspector.tsx](../studio/Inspector.tsx) | — | Exercised | Unverified | Named set and instance swap, limited hover and press styling, no nested swaps |
| 64 | Instance overrides | Partially implemented | [layout.ts](../studio/layout.ts), [useEditor.ts](../studio/useEditor.ts) | Related | Exercised | Unverified | Color override tested, no structural overrides |
| 65 | Design variables | Partially implemented | [layout.ts](../studio/layout.ts), [Layers.tsx](../studio/Layers.tsx) | Related | — | Unverified | One binding per node |
| 66 | Theme modes | Partially implemented | [Layers.tsx](../studio/Layers.tsx), [layout.ts](../studio/layout.ts) | — | — | Unverified | Two document modes only |
| 67 | Shared style library | Partially implemented | [Layers.tsx](../studio/Layers.tsx), [Inspector.tsx](../studio/Inspector.tsx) | — | — | Unverified | Editing a library style currently changes its fill |
| 68 | Assets panel | Partially implemented | [Layers.tsx](../studio/Layers.tsx) | — | — | Unverified | Local document, no favorites or recents |
| 69 | Icon library | Partially implemented | [Layers.tsx](../studio/Layers.tsx) | — | Exercised | Unverified | Twelve original paths, no external collection |
| 70 | Design system auditor | Partially implemented | [Panels.tsx](../studio/Panels.tsx) | — | — | Local | Limited checks on active page |
| 71 | Prototype connections | Partially implemented | [Canvas.tsx](../studio/Canvas.tsx), [Preview.tsx](../studio/Preview.tsx) | — | Exercised | Unverified | One action per node |
| 72 | Interactive triggers | Partially implemented | [Preview.tsx](../studio/Preview.tsx) | — | Exercised | Unverified | Click verified, no complex gesture arbitration |
| 73 | Smart animate | Partially implemented | [Preview.tsx](../studio/Preview.tsx) | — | — | Unverified | Name matching, no path interpolation |
| 74 | Presentation mode | Partially implemented | [Preview.tsx](../studio/Preview.tsx) | — | Exercised | Unverified | No protected viewer links |
| 75 | Scrollable frames | Partially implemented | [Preview.tsx](../studio/Preview.tsx) | — | — | Unverified | Root-level overflow, no sticky elements |
| 76 | Overlay interactions | Partially implemented | [Preview.tsx](../studio/Preview.tsx) | — | — | Unverified | Centered overlay only |
| 77 | Developer inspect | Partially implemented | [output.tsx](../studio/output.tsx), [Inspector.tsx](../studio/Inspector.tsx) | Related | — | Local | Approximate layout CSS |
| 78 | Advanced export | Partially implemented | [output.tsx](../studio/output.tsx), [Panels.tsx](../studio/Panels.tsx) | — | Exercised | Local | Signatures tested, PDF rasterized, backdrop omitted |
| 79 | Design to code | Partially implemented | [output.tsx](../studio/output.tsx) | Related | — | Local | Starting snippets only, no full project generation |
| 80 | Version history | Partially implemented | [storage.ts](../studio/storage.ts), [Panels.tsx](../studio/Panels.tsx) | — | Exercised | Unverified | 30 device-local entries, no remote version store |
| 81 | Liquid glass designer | Partially implemented | [Scene.tsx](../studio/Scene.tsx) | — | — | Unverified | Tint and backdrop preview only, no optical refraction |
| 82 | 3D perspective editor | Partially implemented | [Preview.tsx](../studio/Preview.tsx) | — | — | Local | CSS preview only, no high resolution export |
| 83 | Motion timeline | Partially implemented | [Preview.tsx](../studio/Preview.tsx) | Related | Exercised | Unverified | Per-node keyframes with browser WebM recording, no frame-accurate encoding |
| 84 | Live responsive simulator | Partially implemented | [Preview.tsx](../studio/Preview.tsx) | — | — | Local | Manual side-by-side widths, no collision detection |
| 85 | Accessibility inspector | Partially implemented | [Panels.tsx](../studio/Panels.tsx) | — | — | Local | Solid backgrounds only, no vision simulation or certification |
| 86 | Screenshot to editable design | Partially implemented | [media.ts](../studio/media.ts) | — | — | Unverified | Local English OCR and color regions, no semantic grouping |
| 87 | Physics interactions | Partially implemented | [Preview.tsx](../studio/Preview.tsx) | Related | — | Unverified | Spring preview only |
| 88 | Procedural textures | Partially implemented | [geometry.ts](../studio/geometry.ts), [Scene.tsx](../studio/Scene.tsx) | — | — | Unverified | CPU-generated tiles |
| 89 | Design branching | Partially implemented | [storage.ts](../studio/storage.ts), [Panels.tsx](../studio/Panels.tsx) | Related | — | Unverified | Local forks and record-level merges, no remote branch history |
| 90 | Live code synchronization | Partially implemented | [Panels.tsx](../studio/Panels.tsx), [output.tsx](../studio/output.tsx) | — | — | Local | Explicit local TSX updates only in supported browsers, no GitHub connector |
