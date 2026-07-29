import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Opt-in static export (`out/`), enabled by the Docker build via
  // NEXT_OUTPUT=export. The app is a single, fully client-rendered route (the
  // castle scene is a client-only `ssr: false` dynamic import), so the export is
  // a plain static site nginx serves directly — no Node runtime in production.
  // Local `next dev` / `next build` are unaffected.
  output: process.env.NEXT_OUTPUT === 'export' ? 'export' : undefined,
};

export default nextConfig;
