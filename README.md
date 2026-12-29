# Enigma

[Open the editor](https://test-enigma-nine.vercel.app/editor) · [Classic shared canvas](https://test-enigma-nine.vercel.app/editor?classic=1) · [Feature matrix](docs/FEATURE_MATRIX.md)

Enigma is a browser design editor. Start with a phone or desktop frame, draw inside it, and connect frames in **Prototype**. Use **Present** to try the flow. The screenshot shows a pair of editable screens built from text, shapes and gradients.

![Two mobile layouts in Enigma Studio](docs/editor.jpg)

## Saving and sharing

The default workspace saves to IndexedDB in the current browser. The menu opens recent documents, imports and local copies. Use **Export → enigma** for a portable backup before clearing browser data. The history panel stores checkpoints on this device.

With Liveblocks configured, the Share panel can publish a separate, publicly editable copy. Anyone with the link can change that copy, including people who open a presentation link. Keep confidential work local. **Classic shared canvas** opens the existing Fabric drawing and its original comment threads, reactions and presence.

## Tools

| Keys | Action |
| --- | --- |
| V, H, Space + drag | Select or pan |
| F, R, O, L | Frame, rectangle, ellipse, line |
| P, Shift + P, T | Pen, pencil, text |
| Shift + A | Create a layout or arrange a frame |
| Ctrl / ⌘ + K | Search commands |
| Shift + 1, 2, 0 | Fit page, fit selection, actual size |
| Tab | Hide or restore panels |
| Ctrl / ⌘ + Z, Shift + Z | Undo, redo |

Select two overlapping shapes and choose **Build regions** to keep individual pieces. Select several shapes for boolean operations. Give main components the same **Component set** name and different **Variant** names to switch between them on an instance.

In **Motion timeline**, add a keyframe, edit the layer on the canvas, then add another keyframe at a later time. **Export WebM** records the animation in real time in supported browsers. Keep the tab in front until the download starts.

Use the inspector for constraints, effects, text, components, variables and generated CSS. Export a page or selection as PNG, JPEG, WebP, SVG or raster PDF. Batch exports use ZIP. Backdrop blur is preview-only and fonts can differ between devices. Code output is a starting point.

## Run or host

Use Node 22 or 24 with npm from the repository root.

```sh
npm ci
npm run dev
```

Open [localhost](http://localhost:3000/editor). Local documents work without credentials. To enable collaboration, set `NEXT_PUBLIC_LIVEBLOCKS_PUBLIC_KEY` to a Liveblocks **public** project key in `.env.local` before building. Keep development rooms separate from production. Never put a secret key in that variable.

For a self-hosted deployment, run `npm run build` and `npm start` behind HTTPS. Vercel uses the root Next.js project. Font, OCR and portrait features can fetch external model or font files. Local image processing runs in the browser.

## Contributing

Studio uses React, TypeScript, SVG, IndexedDB, Zod, Paper.js and Liveblocks. Classic uses Fabric.js. See [architecture](docs/ARCHITECTURE.md), [document format](docs/DOCUMENT_FORMAT.md), [benchmarks](docs/PERFORMANCE.md) and [testing](docs/TESTING.md). Include a regression test with editor fixes and distinguish local behavior from multiplayer verification.

MIT as declared by the original project. Dependencies retain their own licenses. Interface icons use Lucide (ISC). Paper.js and Tesseract.js are MIT and Apache-2.0 respectively. Portrait segmentation uses Google's MediaPipe Tasks Vision and the Selfie Segmenter model. Export uses jsPDF and JSZip. The insertable icon paths are original.
