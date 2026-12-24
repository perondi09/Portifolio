/** Clamp a number between min and max (inclusive). */
export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}
