/**
 * Converts HSL (hue in degrees, saturation and lightness in percent) to RGB,
 * with the algorithm of CSS Color 4 (https://www.w3.org/TR/css-color-4/#hsl-to-rgb),
 * so `hslToRgb(210, 100, 50)` is the `rgb(0, 128, 255)` a browser computes for
 * `hsl(210 100% 50%)`. Its piecewise form keeps exact halves exact (0.5 * 255 =
 * 127.5, rounded to 128), where the classic `hue2rgb` form lost them to floating
 * point and gave 127.
 */
export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const hue = ((h % 360) + 360) % 360;
  const saturation = s / 100;
  const lightness = l / 100;
  const a = saturation * Math.min(lightness, 1 - lightness);
  const channel = (n: number): number => {
    const k = (n + hue / 30) % 12;
    const value = lightness - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(Math.max(0, Math.min(255, value * 255)));
  };

  return { r: channel(0), g: channel(8), b: channel(4) };
}
