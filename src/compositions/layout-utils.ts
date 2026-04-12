// Layout utility helpers for multi-resolution composition support.
// Pure functions with no Remotion dependency, testable in any environment.

/**
 * Returns true if the given dimensions represent a portrait orientation
 * (width < height).
 */
export function isPortrait(width: number, height: number): boolean {
  return width < height;
}

/**
 * Returns true if the given dimensions represent a landscape orientation
 * (width > height).
 */
export function isLandscape(width: number, height: number): boolean {
  return width > height;
}

/**
 * Returns a human-readable aspect ratio label for common resolutions.
 *
 * Recognised ratios:
 * - "16:9" for landscape HD/4K (1920x1080, 3840x2160, 1280x720)
 * - "9:16" for portrait (1080x1920, 720x1280)
 * - "custom" for everything else
 */
export function getAspectRatio(width: number, height: number): string {
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const divisor = gcd(width, height);
  const ratioW = width / divisor;
  const ratioH = height / divisor;

  if (ratioW === 16 && ratioH === 9) return "16:9";
  if (ratioW === 9 && ratioH === 16) return "9:16";
  return "custom";
}
