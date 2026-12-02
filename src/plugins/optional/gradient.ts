import type { Plugin, GradientPluginOptions, PigmentContext, PigmentKernel } from '../../types.js';
import { hexToRgb } from '../../utils/hex-to-rgb.js';
import { ColorError } from '../../errors.js';
import { hslToRgb } from '../../utils/hsl-to-rgb.js';
import { paintRgb } from '../../core/ansi.js';
import { registerPluginApi } from '../../core/plugin-api.js';
import type { ColorInput } from '../../types.js';
import { splitGraphemes } from '../../utils/graphemes.js';

type Rgb = { r: number; g: number; b: number };

/** Parse '#hex', 'rgb(r, g, b)' or [r, g, b]. */
function toRgb(color: ColorInput): Rgb | null {
  if (typeof color !== 'string') {
    const [r, g, b] = color;
    return { r, g, b };
  }
  return color.startsWith('rgb(') ? parseRgb(color) : hexToRgb(color);
}

/** Color each character along a gradient from start to end. */
function paintGradient(
  text: string,
  startRgb: Rgb,
  endRgb: Rgb,
  steps: number,
  level: number | undefined
): string {
  // Graphemes, not UTF-16 units: an emoji must not be split into pieces.
  const chars = splitGraphemes(text);
  if (chars.length === 0) {
    return text;
  }
  const colors = interpolateColors(startRgb, endRgb, chars.length, Math.max(2, steps));
  let result = '';
  for (let i = 0; i < chars.length; i++) {
    const colorIndex =
      chars.length === 1 ? 0 : Math.floor((i / (chars.length - 1)) * (colors.length - 1));
    // i < chars.length and colorIndex < colors.length: both lookups are in bounds
    result += paintRgb(chars[i]!, colors[colorIndex]!, false, level);
  }
  return result;
}

/** Cycle each character through the rainbow. */
function paintRainbow(text: string, steps: number, level: number | undefined): string {
  const chars = splitGraphemes(text);
  const colors = generateRainbowColors(chars.length, Math.max(1, steps));
  let result = '';
  for (let i = 0; i < chars.length; i++) {
    result += paintRgb(chars[i]!, colors[i % colors.length]!, false, level);
  }
  return result;
}

/**
 * Optional plugin that provides smooth color gradients between two colors.
 *
 * @example
 * ```typescript
 * import { createPigment } from '@oxog/pigment';
 * import { gradientPlugin } from '@oxog/pigment/plugins';
 *
 * const pigment = createPigment({
 *   plugins: [gradientPlugin()]
 * });
 *
 * pigment.gradient('red', 'blue')('Gradient text');
 * pigment.rainbow('Rainbow text');
 * ```
 */
export function gradientPlugin(options?: GradientPluginOptions): Plugin<PigmentContext> {
  const steps = options?.steps ?? 10;

  return {
    name: 'gradient',
    version: '1.0.0',

    install(kernel) {
      const k = kernel as PigmentKernel;

      k.updateContext({
        gradient: {
          steps,
          enabled: true,
        },
      } as Partial<PigmentContext>);

      // Instance methods: pigment.gradient(start, end)(text), pigment.rainbow(text)
      registerPluginApi(kernel, 'gradient', (start: ColorInput, end: ColorInput) => {
        const startRgb = toRgb(start);
        const endRgb = toRgb(end);
        if (!startRgb || !endRgb) {
          throw new ColorError(`Invalid gradient color: ${String(startRgb ? end : start)}`);
        }
        return (text: string) =>
          paintGradient(String(text), startRgb, endRgb, steps, k.getContext().level);
      });
      registerPluginApi(kernel, 'rainbow', (text: string) =>
        paintRainbow(String(text), steps, k.getContext().level)
      );

      k.on('style:gradient', (data) => {
        const {
          start,
          end,
          text,
          steps: gradientSteps = steps,
        } = data as { start: string; end: string; text: string; steps?: number };

        const startRgb = start.startsWith('#')
          ? hexToRgb(start)
          : start.startsWith('rgb(')
            ? parseRgb(start)
            : hexToRgb(start);
        const endRgb = end.startsWith('#')
          ? hexToRgb(end)
          : end.startsWith('rgb(')
            ? parseRgb(end)
            : hexToRgb(end);

        if (!startRgb || !endRgb) {
          return text;
        }

        const chars = splitGraphemes(text);
        const colors = interpolateColors(startRgb, endRgb, chars.length, gradientSteps);
        let result = '';

        for (let i = 0; i < chars.length; i++) {
          const colorIndex = Math.floor((i / (chars.length - 1)) * (colors.length - 1));
          const color = colors[colorIndex];
          if (color) {
            const open = `\x1b[38;2;${color.r};${color.g};${color.b}m`;
            result += `${open}${chars[i]}\x1b[39m`;
          } else {
            result += chars[i];
          }
        }

        return result;
      });

      k.on('style:rainbow', (data) => {
        const { text, steps: rainbowSteps = steps } = data as { text: string; steps?: number };

        const chars = splitGraphemes(text);
        const colors = generateRainbowColors(chars.length, rainbowSteps);
        let result = '';

        for (let i = 0; i < chars.length; i++) {
          const colorIndex = i % colors.length;
          const color = colors[colorIndex];
          if (color) {
            const open = `\x1b[38;2;${color.r};${color.g};${color.b}m`;
            result += `${open}${chars[i]}\x1b[39m`;
          } else {
            result += chars[i];
          }
        }

        return result;
      });
    },
  };
}

function parseRgb(rgb: string): { r: number; g: number; b: number } | null {
  const match = rgb.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
  if (!match) {
    return null;
  }
  return { r: Number(match[1]), g: Number(match[2]), b: Number(match[3]) };
}

function interpolateColors(
  start: { r: number; g: number; b: number },
  end: { r: number; g: number; b: number },
  length: number,
  steps: number
): Array<{ r: number; g: number; b: number }> {
  const colors: Array<{ r: number; g: number; b: number }> = [];

  for (let i = 0; i < steps; i++) {
    const ratio = i / (steps - 1);
    colors.push({
      r: Math.round(start.r + (end.r - start.r) * ratio),
      g: Math.round(start.g + (end.g - start.g) * ratio),
      b: Math.round(start.b + (end.b - start.b) * ratio),
    });
  }

  return colors;
}

function generateRainbowColors(
  length: number,
  steps: number
): Array<{ r: number; g: number; b: number }> {
  const colors: Array<{ r: number; g: number; b: number }> = [];

  for (let i = 0; i < steps; i++) {
    const hue = (i / steps) * 360;
    const rgb = hslToRgb(hue, 100, 50);
    colors.push(rgb);
  }

  return colors;
}
