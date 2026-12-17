# Enigma - Open Source Editor

https://github.com/user-attachments/assets/818f4e79-425a-441d-8fc8-b6341b83c1be
## 📺 Demo Video

If the video is buffering, click below image to watch on YouTube
##
[![Watch the demo](https://github.com/user-attachments/assets/742970bc-06d7-47da-abad-db87c81766ae)](https://youtu.be/72QcvtMi8KY)


##
Enigma is a free, open-source design and prototyping tool that enables real-time collaboration, built using **TypeScript, Tailwind CSS, Fabric.js, and Canvas API**. It provides a seamless experience for designers and developers to create, edit, and share designs effortlessly.

## 🚀 Features

- **Real-time Collaboration** – Work with multiple users simultaneously.
- **Canvas-Based Design** – Powered by Fabric.js for a smooth editing experience.
- **Custom Shapes & Elements** – Draw, edit, and manipulate elements easily.
- **Layer Management** – Organize and control design elements efficiently.
- **Intuitive UI** – Built with Tailwind CSS for a clean and responsive design.
- **Performance Optimized** – TypeScript ensures type safety and scalability.

## 🛠️ Tech Stack

- **Frontend:** TypeScript, Tailwind CSS
- **Canvas Rendering:** Fabric.js, HTML5 Canvas API
- **Backend (if applicable):** LiveBlocks

## 📦 Installation

Clone the repository and install dependencies:

```sh
git clone https://github.com/Arhaan-Siddiquee/Enigma.git
cd Enigma
npm ci
```

## Landing page and editor

Run the Next.js app from the repository root. Both routes use the same deployment.

- [Home](https://test-enigma-nine.vercel.app/) includes the interactive landing page. Its playground runs locally and never writes to the shared canvas.
- [Editor](https://test-enigma-nine.vercel.app/editor) opens the existing Liveblocks room, `fig-room`. Share this URL for direct access. Everyone in that room can see and change the same design.

To run the editor locally, create `.env.local` at the repository root and set `NEXT_PUBLIC_LIVEBLOCKS_PUBLIC_KEY` to a **public** key from a development Liveblocks project. The landing page works without a key. In Vercel, set the same variable name for each applicable environment before building. Use separate development and production projects to keep test edits isolated.

## 🚀 Running the Project

Start the development server:

```sh
npm run dev
```

## 📄 License

This project is licensed under the MIT License.
