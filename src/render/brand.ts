/** Contrast of a #rrggbb colour against white (WCAG). */
export function contrastOnWhite(hex: string): number {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`mainColor must look like #1a2b3c, not "${hex}"`);
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

export function brandCss(mainColor: string): string {
  if (contrastOnWhite(mainColor) < 4.5) throw new Error(`mainColor ${mainColor} is too pale to read on white`);
  const widths = Array.from({ length: 25 }, (_, i) => `.w${i + 6} { --ch: ${i + 6}; }`).join("");
  return `:root { --main: ${mainColor}; }${widths}`;
}
