/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep the app deployable on Vercel Hobby with no extra config.
  reactStrictMode: true,
  // Screenshots uploaded as a fallback are stored under /public/uploads
  // locally. On Vercel this directory is ephemeral — see
  // src/app/api/upload-screenshot/route.ts for the production note.
};
module.exports = nextConfig;
