# Editor architecture

The landing page and its playground are separate from the client-only editor. Studio styles are scoped under .studio. Studio uses SVG so nested transforms, clipping, masks, text, interactive paths and export can share one scene.

- model.ts validates version 2, hierarchy, references and bounds. layout.ts resolves linked values and measures children bottom-up before distributing available space top-down.
- useEditor.ts owns document transactions and local selection, view and preferences. Studio.tsx maps keyboard, palette and context requests to commands. Canvas.tsx previews pointer gestures and commits at release. Layers.tsx windows the tree. Inspector.tsx edits selected properties.
- Scene.tsx renders the hierarchy. geometry.ts constructs paths, tile textures and Paper operations. media.ts loads raster and font inputs. trace.worker.ts quantizes pixels off the UI thread.
- changes.ts diffs serialized records, reverses matching changes for undo, and computes three-way branch conflicts. Local storage uses IndexedDB and a same-origin BroadcastChannel. A small pending journal uses session storage when available. Cameras and panel state stay local.
- Preview.tsx derives presentation, responsive and timeline states. output.tsx mounts an isolated SVG for export. Imported TSX is read as text and never evaluated.

## Cloud access

The editor opens a local workspace unless a document is selected. A private cloud copy receives a database-generated UUID. No existing local or legacy documents are automatically uploaded or claimed.

- The auth handler delegates sign-in, verification, password recovery and sign-out to Neon Auth. The Next proxy completes the OAuth exchange on /editor.
- The files route accepts same-origin JSON POSTs, reads the server session and passes only verified identities to lib/files.ts. It never trusts a user ID or effective role from the browser. Requests and validated document bodies have separate size limits.
- Only the immutable owner can issue, change or remove grants and enable a viewer link. A pending invitation matches a normalized verified email for seven days. Acceptance binds the membership to the account ID. A link alone never grants edit rights.
- Reads check membership or viewer access. Anonymous viewers receive the entire document and no presence information. Editor pointers are associated with a signed-in account. The latest pointer is stored per file and account, shown for 15 seconds and removed on membership removal.
- Saves check both edit permission and revision in the update statement. A stale revision triggers a fresh read and a record-level merge. Changes to different layers can survive a race. When two clients modify the same record, the already committed change wins. Undo skips records changed since the transaction.
- studio/cloud.ts polls more slowly in background tabs. A loss of access clears the current scene and undo stack on the next authorization check. A server cannot retract files already downloaded. Automatic cloud snapshots stay in memory. Named cloud versions use enigma.checkpoints. Pending deltas use per-tab session storage. Local branch workflows use IndexedDB.

The current API limits owners to 100 cloud files and lists up to 250 results. Host-level request limits and storage monitoring are advisable for deployments with open registration. A production deployment should retire the earlier public provider key separately.
