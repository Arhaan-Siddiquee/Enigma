# Editor architecture

The landing page and its playground are separate from the client-only editor. Studio styles are scoped under .studio. The classic query selects the original Fabric workspace. Studio uses SVG so nested transforms, clipping, masks, text, interactive paths and export can share one scene.

- model.ts validates version 2, hierarchy, references and bounds. layout.ts resolves linked values and measures children bottom-up before distributing available space top-down.
- useEditor.ts owns document transactions and local selection, view and preferences. Studio.tsx maps keyboard, palette and context requests to commands. Canvas.tsx previews pointer gestures and commits at release. Layers.tsx windows the tree. Inspector.tsx edits selected properties.
- Scene.tsx renders the hierarchy. geometry.ts constructs paths, tile textures and Paper operations. media.ts loads raster and font inputs. trace.worker.ts quantizes pixels off the UI thread.
- storage.ts diffs serialized records, reverses matching changes for undo, and computes three-way branch conflicts. Local storage uses IndexedDB and a same-origin BroadcastChannel. A small pending journal uses session storage when available. Public rooms store layer records on the server-created Liveblocks root object and share pointer presence. Local cameras and panels stay outside the room.
- Preview.tsx derives presentation, responsive and timeline states. output.tsx mounts an isolated SVG for export. Imported TSX is read as text and never evaluated.

## Boundaries

The public-key room provider offers no private account or viewer permission boundary. Studio never uploads a local document without explicit publication. A private server-authorized room system needs an identity provider, server-side membership checks and a separately secured Liveblocks project. Existing public room credentials must remain separate.

Conflicts within one layer or within the document header are last-writer-wins. Undo skips records whose values have since changed. Concurrent reparenting and offline restoration still need integration testing. Deeply changed components do not regenerate instance subtrees. Layout and history still traverse whole documents at commit time.
