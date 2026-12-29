# Enigma

[Studio](https://test-enigma-nine.vercel.app/editor) · [Interactive tour](https://test-enigma-nine.vercel.app/#studio) · [Watch the screen recording](https://test-enigma-nine.vercel.app/demo.mp4) · [Download the Orbit file](https://test-enigma-nine.vercel.app/orbit.enigma)

Enigma is a browser editor for drawing interfaces, building components and trying out flows. Open a blank canvas without signing up. Your first draft stays in this browser.

[![Screen recording of editing the Orbit exhibition artwork and trying its ticket prototype](docs/demo.webp)](https://test-enigma-nine.vercel.app/demo.mp4)

## Try the file in the recording

Download **orbit.enigma** above. In Studio, open the menu beside the orange mark, choose **Import**, then press **Shift + 1** to fit both screens. Select the orange background and change its fill. Hit **Present**, then click **Get your pass** to follow the transition. Both screens are built from editable layers.

## Bring someone in

1. Sign in with Google or create an account and verify your email. Choose **Share → Create private copy**. The local draft stays on this device.
2. Enter their email, choose **Can edit** or **Can view**, and select **Invite**. You can invite someone before they register.
3. Send them the file link or have them open **Files & invitations** from their account. Invitations appear in the app and expire after seven days. Enigma does not send invitation emails.
4. They sign in with the invited address and accept. The owner can change roles, renew expired invites and remove access in **Share**.

Only the owner and accepted editors can change the file. **General access** starts restricted. The owner can enable a read-only link for anyone, including signed-out visitors. This exposes the entire document, including hidden layers. Turn it off to end anonymous access. Removing a member while the link is enabled still leaves them the same view as any visitor.

Cloud copies support up to 3 MB of document data each. Changes sync every few seconds. Wait for **Synced** before closing a tab. Cloud checkpoints last for the session. Use **Save .enigma** for a portable backup of any design you can edit.

## Around the canvas

| Shortcut | Action |
| --- | --- |
| V, H, Space + drag | Select or pan |
| F, R, O, L | Frame, rectangle, ellipse, line |
| P, Shift + P, T | Pen, pencil, text |
| Shift + A | Arrange a frame or create a layout |
| Ctrl / ⌘ + K | Find a command |
| Shift + 1, 2, 0 | Fit page, fit selection, actual size |
| Tab | Hide or restore the panels |

Select overlapping shapes and choose **Build regions** to keep just the pieces you want. Turn a layer into a component and use named variants to switch between states. Add two keyframes in **Motion timeline** and record a WebM in a supported browser. Export the page or selection as PNG, JPEG, WebP, SVG or raster PDF.

## Run locally

Use Node 22 or 24 and npm.

```sh
npm ci
npm run dev
```

Open [the local editor](http://localhost:3000/editor). Local files use IndexedDB. Clearing site data removes them. Fonts, OCR and portrait tools may download external assets.

### Optional accounts and collaboration

Use a dedicated Neon database with Neon Auth enabled. Run [the schema](db/schema.sql) as the database owner. Grant the app role usage on the enigma schema and select, insert, update and delete on its three tables. Keep auth tables separate. Enable Google and verified email with one-time codes in the auth settings and allow the exact origin of your deployment.

Set these server-only variables in `.env.local` or your hosting provider.

| Variable | Value |
| --- | --- |
| DATABASE_URL | Connection string for the restricted app role |
| NEON_AUTH_BASE_URL | Auth endpoint for the same database branch |
| NEON_AUTH_COOKIE_SECRET | A strong random secret of at least 32 characters |

Use HTTPS in production. Run `npm run build`, then `npm start`. Use separate credentials for development. The old public rooms are disconnected. Their data and keys are managed separately at the original provider.

[Testing](docs/TESTING.md) · [Architecture](docs/ARCHITECTURE.md) · [Native format](docs/DOCUMENT_FORMAT.md) · [Feature coverage](docs/FEATURE_MATRIX.md) · [Benchmarks](docs/PERFORMANCE.md)

MIT as declared by the original project. Dependencies retain their own licenses. Interface icons use Lucide. Vector operations use Paper.js. OCR and segmentation use Tesseract.js and MediaPipe. Export uses jsPDF and JSZip.
