import type { NextConfig } from "next";

/**
 * Next.js configuration.
 *
 * `output: "standalone"` produces a minimal server bundle under `.next/standalone/`
 * consumed by `frontend/Dockerfile` for production deployments.
 */
const apiUrl = process.env.NEXT_PUBLIC_API_URL?.trim() ?? "";
if (process.env.NODE_ENV === "production" && apiUrl === "") {
  throw new Error(
    "NEXT_PUBLIC_API_URL must be set to a non-empty value for production builds."
  );
}

const nextConfig: NextConfig = {
  output: "standalone",
  /** Oculta el icono/indicador de desarrollo de Next en el navegador. */
  devIndicators: false,
  /**
   * Photolog images are absolute URLs (S3/MinIO/CDN). Skip the optimizer so we
   * do not need exhaustive remotePatterns; blur placeholder still works.
   */
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
