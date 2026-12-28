/**
 * Validates that an external URL uses an explicit http(s) scheme.
 * Blocks javascript:, data:, vbscript:, file:, and malformed URLs.
 */
export function sanitizeExternalUrl(
  raw: string | null | undefined,
): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}
