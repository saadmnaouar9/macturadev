import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@react-pdf/renderer", "bcryptjs", "@electric-sql/pglite"],
  // Mode Démo : les fichiers WebAssembly/données de PGlite doivent être embarqués dans les fonctions Vercel
  // Les polices des PDF (assets/fonts) sont lues au moment de la génération : sans cette ligne elles ne sont pas déployées sur Vercel et le téléchargement échoue (500)
  outputFileTracingIncludes: { "/**": ["./node_modules/@electric-sql/pglite/dist/**"], "/api/pdf/**": ["./assets/fonts/**"] },
  poweredByHeader: false,
  experimental: {
    serverActions: { bodySizeLimit: "2mb" },
    // Cache du routeur côté client : revenir sur une page vue il y a < 30 s est instantané.
    // Les actions serveur (revalidatePath) et router.refresh() invalident ce cache : aucune donnée périmée après une modification.
    staleTimes: { dynamic: 30, static: 60 },
    optimizePackageImports: ["lucide-react", "recharts", "framer-motion"],
  },
  async headers() {
    return [
      // Ressources statiques de marque : cache long (revalidation 1 jour au-delà de 7 jours).
      ...["/brand/:path*"].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      })),
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
