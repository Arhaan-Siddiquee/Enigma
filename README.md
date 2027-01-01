# Enigma

[Windows x64 installer](https://test-enigma-nine.vercel.app/Enigma-Setup-x64.exe) · [Studio](https://test-enigma-nine.vercel.app/editor) · [Interactive tour](https://test-enigma-nine.vercel.app/#studio) · [Watch the screen recording](https://test-enigma-nine.vercel.app/demo.mp4) · [Download the Orbit file](https://test-enigma-nine.vercel.app/orbit.enigma)

Enigma is a Windows and browser editor for drawing interfaces, building components and trying out flows. Open a blank canvas without signing up. Your first draft stays on this device.

[![Screen recording of editing the Orbit exhibition artwork and trying its ticket prototype](docs/demo.webp)](https://test-enigma-nine.vercel.app/demo.mp4)

## Windows desktop

[Download Enigma Studio 1.0 for Windows x64](https://test-enigma-nine.vercel.app/Enigma-Setup-x64.exe). Run the installer, then open Enigma Studio from Start. It installs for your Windows account. The installer is unsigned and Windows may show an unknown publisher warning.

Use Windows 10 or 11 x64 with .NET Framework 4.8 and Microsoft Edge WebView2. If the runtime is missing, the app offers to open Microsoft's download page. The packaged editor, default font and local documents work offline once the runtime is installed.

- **Ctrl+S** saves a portable copy. **Ctrl+O** imports a document or image. Windows **Open with → Enigma Studio** imports a local `.enigma` file as a new draft. Editing a draft leaves the original file intact.
- **Ctrl+L** opens a shared Enigma link. Use email and password for desktop sign-in. Google sign-in is available in the browser. Private files, invitations, AI and remote assets require a connection. Signing in does not upload your drafts. Use **Share → Create private copy** to collaborate.
- The Windows app and your browser have separate local workspaces. Move drafts between them with `.enigma` files. To update, close Enigma and run the new installer. Uninstalling from Windows Settings preserves drafts and session data under `%LOCALAPPDATA%\Enigma Studio\Profile`. Sign out before uninstalling on a shared device.

Verify this release using `Get-FileHash .\Enigma-Setup-x64.exe -Algorithm SHA256`. The expected digest is `4833e8ed25021d589f5d1e50cf1655126756b0845f9ff3b99348d1660ee7cedc`.

### Build the desktop app

On Linux, install Node.js 22+, Mono with Windows Forms and mcs, NSIS 3, ImageMagick, curl and unzip. Run `npm ci` and `npm run desktop:build`. The script verifies the pinned WebView2 SDK and writes `build/Enigma-Setup-x64.exe`. The site serves the release copy in `public/`. To exercise the bundled editor offline, install Playwright Chromium or set `CHROMIUM_PATH` and run `npm run desktop:test`. The test simulates the host in Chromium. Windows is required to test native installation, shell integration and system dialogs.

## Try the file in the recording

Download **orbit.enigma** above. In Studio, open the menu beside the orange mark, choose **Import**, then press **Shift + 1** to fit both screens. Select the orange background and change its fill. Hit **Present**, then click **Get your pass** to follow the transition. Both screens are built from editable layers.

## Bring someone in

1. Sign in with Google or create an account and verify your email. Choose **Share → Create private copy**. The local draft stays on this device.
2. Enter their email, choose **Can edit** or **Can view**, and select **Invite**. You can invite someone before they register.
3. Send them the file link or have them open **Files & invitations** from their account. Invitations appear in the app and expire after seven days. Enigma does not send invitation emails.
4. They sign in with the invited address and accept. The owner can change roles, renew expired invites and remove access in **Share**.

Only the owner and accepted editors can change the file. **General access** starts restricted. The owner can enable a read-only link for anyone, including signed-out visitors. This exposes the entire document, including hidden layers. Turn it off to end anonymous access. Removing a member while the link is enabled still leaves them the same view as any visitor.

Cloud copies support up to 3 MB of document data each. Changes sync every few seconds. Wait for **Synced** before closing a tab. Automatic cloud snapshots last for the session. Use **History → Save cloud version** to keep the last ten named versions for all editors. Use **Save .enigma** for a portable backup of any design you can edit.

## Studio tools

Open **Studio tools** in the top bar or the document menu.

| Tool | How to use it |
| --- | --- |
| Workspace | Name the team workspace, organize project pages into folders and invite collaborators with Share. One workspace is one file. All projects share permissions, components, tokens and styles. |
| Nested components | Create an instance of a frame or group. Changes to the source tree propagate to linked descendants. Property overrides stay local. The document depth limit is 64. |
| Breakpoints | Select a source frame and preview phone, tablet and desktop widths. Create linked instances with independent width and child geometry. Use constraints and auto layout to control reflow. |
| Versions | Compare a checkpoint with the current page. Colored outlines mark changed layers. Choose records to merge or restore the entire document. |
| Mesh | Select a shape. Drag and recolor up to 16 control points. |
| Network | Draw a path, start a branch from any joint, and drag connected joints. Reopen a selected network to edit its straight edges. |
| Physics | Select unlocked siblings. Set gravity, bounce, horizontal velocity or a spring. Bake 2.5 seconds to the motion timeline. Collision handling uses vertical impacts between rectangular bounds. |
| 3D | Orbit and light a mesh in WebGL 2. Import a self-contained GLB up to 12 MB. The stage uses one adjustable material. Models up to 1.3 MB can reopen from the selected render. Larger models insert as images. |
| Assistant | Sign in and verify your address. Select an image to reconstruct a frame with editable text and flat regions. Analyze the page for alignment and contrast issues or insert a suggested layer. |

The assistant uses nearest-neighbor prediction, sibling alignment statistics and contrast checks. Analysis sends up to 300 layer records containing geometry, colors and identifiers. English OCR and portrait segmentation run in the browser and may download models. Complex backgrounds, text and spacing may need correction. No paid language model is called. The server checks verified sessions and counts up to 30 actions per account per database day across analysis, screenshot conversion, portrait cutouts and hand tracking starts. Failed attempts after authorization count too.

Cloud designs must open online. Once loaded, edits can continue during a connection loss. Pending changes are journaled in tab storage by account and file, then merged on reconnection. Changes already committed on a conflicting layer take priority. Keep the tab open until it says **Synced**. A reload needs online verification and recovery depends on available session storage. Closing a tab can discard offline work.

## Creative studio

Select a layer, then open **Studio tools**. For a quick interactive demo, put a shape inside a frame. Under **Motion nodes**, connect pointer X to rotation, set gain to 90 and offset to -45, then run the presentation. Move across the frame to turn the shape.

### Design

- **Materials** adds glass distortion, color separation, frost, procedural textures and an editable effect stack. Glass needs detail behind the layer. Backdrop filters and perspective rendering vary by browser and export format.
- **Warp & blend** lets you drag four corners or select two sibling layers and generate intermediate layers. Blends interpolate properties, not arbitrary vector topology.
- **Typography** controls variable font axes, optical sizing, kerning, ligatures and numerals. Choose a font that supports the settings.

### Motion

- **Motion nodes** uses rows of connected inputs, transforms and outputs. Stack rows to combine signals. For parallax, set vertical overflow on a frame with content past its bottom, then add scroll motion or pin a child.
- **Curve & path** edits easing with two handles. Baking a sibling path replaces the selected layer’s motion keys with 101 samples over 2.5 seconds.
- **Particles** adds a pointer-responsive emitter. **Shader** runs GLSL locally with WebGL and inserts the current frame as a still image. Shader code does not run in a shared presentation.
- Open **Present → Simulation** for audio files, microphone input or hand tracking. Camera and microphone require permission. Media stays in the browser. Starting hand tracking requires a verified account, uses one assistant action and downloads a model. Live signals are for playback. Use motion keys for repeatable video exports.

### Prototypes

- In **Prototype**, assign a field to a variable such as `answer`. Put `{{answer}}` in a text layer to show the value. Add a condition to a button to write a value or branch to another frame. Form input stays in the presentation.
- Bind a text layer to a public HTTPS JSON endpoint and a property path. The viewer must approve each fetch. The browser omits credentials and the endpoint must allow cross-origin reads. Keep secrets out of URLs saved in files.
- Use **Present → Simulation** to try phone, tablet and desktop layouts or approximate vision differences. These previews cannot certify accessibility.
- Enter a usability task and ask the participant to start it. With consent, the session records click targets and timing locally. Finish and export the session as JSON. Field values are excluded.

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

Use a dedicated Neon database with Neon Auth enabled. Run [the schema](db/schema.sql) as the database owner. Grant the app role usage on the enigma schema and select, insert, update and delete on its file, membership and presence tables. Grant select, insert and update on enigma.assist_usage, plus select, insert and delete on enigma.checkpoints. Keep auth tables separate. Enable Google and verified email with one-time codes in the auth settings and allow the exact origin of your deployment.

Set these server-only variables in `.env.local` or your hosting provider.

| Variable | Value |
| --- | --- |
| DATABASE_URL | Connection string for the restricted app role |
| NEON_AUTH_BASE_URL | Auth endpoint for the same database branch |
| NEON_AUTH_COOKIE_SECRET | A strong random secret of at least 32 characters |

Use HTTPS in production. Run `npm run build`, then `npm start`. Use separate credentials for development. The old public rooms are disconnected. Their data and keys are managed separately at the original provider.

[Testing](docs/TESTING.md) · [Architecture](docs/ARCHITECTURE.md) · [Native format](docs/DOCUMENT_FORMAT.md) · [Feature coverage](docs/FEATURE_MATRIX.md) · [Benchmarks](docs/PERFORMANCE.md)

MIT as declared by the original project. Dependencies retain their own licenses. Interface icons use Lucide. Vector operations use Paper.js. OCR and segmentation use Tesseract.js and MediaPipe. Export uses jsPDF and JSZip.
