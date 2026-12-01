/**
 * The token from the Shortcut's Authorization header. Guaca copies it as «Bearer <token>», but people also
 * paste the bare token, or paste «Bearer <token>» after a «Bearer » that was already there: all three work.
 */
export function walletToken(header: string | null | undefined): string | null {
  const token = (header ?? "").replace(/^(\s*bearer\b\s*)+/i, "").trim();
  return token && !/\s/.test(token) ? token : null;
}
