import type { MetadataRoute } from "next";
import { APP_NAME, APP_TAGLINE, ICON_VERSION } from "@/lib/brand";

/** Lets the phone install Guaca as an app: own icon, full screen, no browser bar. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    // Same identity Chrome already derived from start_url, now explicit so it never changes.
    id: "/",
    name: APP_NAME,
    short_name: APP_NAME,
    description: APP_TAGLINE,
    lang: "es-CO",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0c0a09",
    theme_color: "#0c0a09",
    categories: ["finance"],
    icons: [
      { src: `/icons/icon-192.png?v=${ICON_VERSION}`, sizes: "192x192", type: "image/png", purpose: "any" },
      { src: `/icons/icon-512.png?v=${ICON_VERSION}`, sizes: "512x512", type: "image/png", purpose: "any" },
      { src: `/icons/maskable-512.png?v=${ICON_VERSION}`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Registrar gasto", url: "/movimientos#nuevo" },
      { name: "Pagos del mes", url: "/pagos" },
    ],
  };
}
