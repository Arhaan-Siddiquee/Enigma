# Verification

Use Node 22 or 24. Install with npm ci. Run the commands in order so the build does not replace the generated type directory during a separate type check.

```sh
npm test
npm run lint
npm run build
npx tsc --noEmit --noUnusedLocals --noUnusedParameters
npx playwright install chromium
npx playwright test --repeat-each=2
npm audit --omit=dev
```

The Playwright config starts the production server on port 3460. CHROMIUM_PATH can point to an installed browser. The seven local browser tests use fresh profiles and local-only documents. They cover six desktop viewport sizes, mobile presentation, frame creation, styling, text, icon insertion, linked component changes, an override, undo and redo, checkpoint restoration, reopening, seven download signatures, PNG dimensions, SVG content, auto layout, prototype navigation, vector union, page duplication, guide persistence, overlap selection and variant switching. The WebM test plays a downloaded file and compares the color at a fixed point before and after motion. A two-tab regression test holds one pointer down until the other tab saves, then checks both shapes, undo, redo and reload.

Twelve Node tests pass for geometry, hierarchy, validation, layout, diff conflict handling, variables, component inheritance, code generation and animation math. Strict typing passed. Lint has nine existing Classic hook warnings. The build reports a Paper.js bundler warning and React 18 deprecation. The browser union test exercises the Paper.js chunk.

## Security notes

The production dependency audit reported 0 critical, 2 high and 1 moderate findings, involving legacy Fabric, glob and minimatch. Upgrading Fabric changes its APIs and needs regression coverage for the classic room. Do not treat this as a clean audit.

Native documents have schema, size and reference checks. SVG import reads path attributes without inserting the original markup. Raster import re-encodes supported images. Local TSX sync checks for matching markers, rechecks the file before writing and requires a separate Apply action. There is no code execution path for imported files. These checks are not a penetration test. Additional work includes stronger resource limits, server-side private access, rate limits and CSP compatibility testing with model workers and fonts.

For multiplayer QA use a new public test room and two independent browser contexts. Never run destructive tests against the legacy room. Check both edit directions, simultaneous changes, undo, offline edits and reconnect before certifying multiplayer support.

## Live checks

The December 29 rollout verified the landing page, Classic canvas mount, Studio frame creation, presentation mount, PNG download and persistence on the production domain. Two isolated Chromium contexts in a new public test document verified bidirectional shape creation, concurrent additions, per-user undo and reconnection after going offline. An earlier simultaneous first-open attempt timed out. This prompted a change to use fields on the server-created storage root so that clients no longer create competing child maps. A subsequent simultaneous first-open check passed. Both browsers reported two participants and retained five objects after concurrent additions, undo, redo, offline editing, reconnect and reload.

A later session exposed an intermittent failure when one collaborator saved a shape while a second person was still drawing. The editor now appends the new layer to the latest document on release. It continues to reject conflicting changes to an existing layer during a drag. The production checks also covered zoom controls, toggling the minimap, entering and leaving focus mode, variant swapping, region picking and video playback.

Detailed role enforcement, comments, reactions, complex remote layouts, individual media model outputs and cross-browser parity remain unverified. Existing production artwork was not used as a test fixture.
