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

The Playwright config starts the production server on port 3460. Set CHROMIUM_PATH to use an installed Chromium binary.

The Node suite covers geometry, layout, document validation, record conflicts, variables, components, code generation, animation and file permissions. The permissions test executes the production queries and schema using a disposable Postgres database in memory.

The browser suite covers six desktop sizes, the reduced-motion mobile tour, drawing, history, components, downloads, auto layout, prototypes, editable vector operations, pages, guides, shape regions, variants, WebM playback and concurrent local tabs.

The sharing test runs three isolated browser contexts with synthetic sessions and the real file action handler against an in-memory database. It checks denial before invitation, acceptance, collaborative editing, downgrade, removal and switching link access on and off. These tests never send an email or sign in to a real provider.

## Deployment checks

Use a fresh browser profile. Check the icon, tour and account form. Anonymous requests to list files or read an unknown private file must fail. Check the OAuth redirect without logging in. For a full identity test use two controlled, verified test accounts and a disposable file. Repeat the invite and revocation flow and verify that a signed-out visitor sees the file only while public viewing is enabled.
