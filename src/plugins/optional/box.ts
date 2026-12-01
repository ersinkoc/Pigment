import type { Plugin, BoxPluginOptions, PigmentContext, PigmentKernel } from '../../types.js';
import { BOX_BORDERS } from '../../constants.js';
import type { BoxOptions } from '../../types.js';
import { paintRgb } from '../../core/ansi.js';
import { registerPluginApi } from '../../core/plugin-api.js';
import { hexToRgb } from '../../utils/hex-to-rgb.js';
import { StyleError } from '../../errors.js';

/**
 * Optional plugin that provides box drawing with borders.
 *
 * @example
 * ```typescript
 * import { createPigment } from '@oxog/pigment';
 * import { boxPlugin } from '@oxog/pigment/plugins';
 *
 * const pigment = createPigment({
 *   plugins: [boxPlugin()]
 * });
 *
 * pigment.box('Hello World');
 * // ┌─────────────┐
 * // │ Hello World │
 * // └─────────────┘
 *
 * pigment.box('Error!', { border: 'double', padding: 2 });
 * ```
 */
export function boxPlugin(options?: BoxPluginOptions): Plugin<PigmentContext> {
  const border = options?.border ?? 'single';
  const padding = options?.padding ?? 1;

  return {
    name: 'box',
    version: '1.0.0',

    install(kernel) {
      const k = kernel as PigmentKernel;

      k.updateContext({
        box: {
          border,
          padding,
          enabled: true,
          borders: BOX_BORDERS
        }
      } as Partial<PigmentContext>);

      const draw = (text: string, opts: BoxOptions = {}): string => {
        const { border: boxBorder = border, padding: boxPadding = padding, bgColor } = opts;
        const chars = BOX_BORDERS[boxBorder];
        if (!chars) {
          throw new StyleError(`Unknown box border: ${String(boxBorder)}`);
        }
        const lines = text.split('\n');
        const width = Math.max(...lines.map((l) => l.length)) + boxPadding * 2;
        const pad = ' '.repeat(boxPadding);

        const top = `${chars.tl}${chars.h.repeat(width)}${chars.tr}`;
        const middle = lines.map((line) => {
          const paddedLine = pad + line.padEnd(width - boxPadding * 2) + pad;
          return `${chars.v}${paddedLine}${chars.v}`;
        });
        const bottom = `${chars.bl}${chars.h.repeat(width)}${chars.br}`;

        const result = [top, ...middle, bottom].join('\n');

        if (bgColor) {
          // hexToRgb throws ColorError if invalid, so no null check needed
          return paintRgb(result, hexToRgb(bgColor), true, k.getContext().level);
        }

        return result;
      };

      // Instance method: pigment.box(text, { border, padding, bgColor })
      registerPluginApi(kernel, 'box', (text: string, opts?: BoxOptions) => draw(String(text), opts));

      k.on('style:box', (data) => {
        const { text, ...opts } = data as { text: string } & BoxOptions;
        return draw(text, opts);
      });
    }
  };
}
