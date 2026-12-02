/** The product's name, in one place so renaming it is a one-line change. */
/** The name the person gave (when signing up or in Ajustes), or "" when there is none yet. */
export function profileName(user: { user_metadata?: Record<string, unknown> | null } | null | undefined): string {
  const name = user?.user_metadata?.name;
  return typeof name === "string" ? name.trim() : "";
}

export const APP_NAME = "Guaca";
export const APP_TAGLINE = "Tu plata, clara y en movimiento.";

/**
 * Bump when the app icon changes: a new URL is what tells Android (Chrome) to refresh the icon already
 * on the home screen. iOS never refreshes it; there the app has to be removed and added again.
 */
export const ICON_VERSION = 3;

/**
 * The Apple Wallet shortcut, shared from the Shortcuts app as an iCloud link (no token inside). It carries the
 * /api/wallet address, so when the domain changes the shortcut is edited, shared again and this link replaced.
 */
export const WALLET_SHORTCUT_URL = "https://www.icloud.com/shortcuts/1d44dcc00f274ab8895f684f02b801f3";

/**
 * The Wallet video tutorial, shown in a sheet from the guide. null hides the button until the video is ready.
 * Phones keep videos they already played: a new version goes in a new file name (-v3, -v4…), never over the old one.
 */
export const WALLET_VIDEO_URL: string | null = "/videos/guaca-wallet-v3.mp4";
