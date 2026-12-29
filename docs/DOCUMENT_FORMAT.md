# Native files

A .enigma file is JSON. The schema in studio/model.ts is authoritative. Version 2 stores name, pages, nodes, tokens, styles and mode. Page records hold IDs, names and guides. Each layer has a stable ID, a page, a parent (root for top-level layers), a numeric order, and coordinates in its parent's space. Children are derived by parent ID and ordered by order then ID. Angles are degrees about the local center. Width and height must be positive.

- Up to 100 pages and 12,000 nodes, with 64 levels of nesting. IDs must be unique. Missing parents, cross-page parents, cycles, unknown versions and unsafe image schemes are rejected.
- Optional fields carry presentation links, keyframes, paint stops, shadows, responsive settings and component references. Images in the portable format use PNG, JPEG or WebP data URLs. Raster imports can be resized. Plain SVG imports extract validated path data only.
- Studio room names begin with enigma-v2-shared-. New rooms prefix root keys with v2_. Earlier Studio maps remain readable and writable. The @ record stores the document header. Each other key is a layer ID. Presence and session preferences are never part of a native export.
- The historic fig-room format is preserved in place through Classic. There is no automatic destructive conversion or direct legacy-to-Studio importer. Opening a native file creates a separate local document.
