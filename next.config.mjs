/** @type {import('next').NextConfig} */
const nextConfig = {
  // The canvas loads Paper only in the browser. Its Node adapter needs a DOM.
  serverExternalPackages: ["paper"],
};
export default nextConfig;
