import type { Plugin, BoxPluginOptions, PigmentContext, PigmentKernel } from '../../types.js';
import { BOX_BORDERS, ownEntry } from '../../constants.js';
import type { BoxOptions } from '../../types.js';
import { paintRgb } from '../../core/ansi.js';
import { registerPluginApi } from '../../core/plugin-api.js';
import { hexToRgb } from '../../utils/hex-to-rgb.js';
import { StyleError } from '../../errors.js';
import { splitGraphemes } from '../../utils/graphemes.js';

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
          borders: BOX_BORDERS,
        },
      } as Partial<PigmentContext>);

      const draw = (text: string, opts: BoxOptions = {}): string => {
        const { border: boxBorder = border, padding: boxPadding = padding, bgColor } = opts;
        const chars = ownEntry(BOX_BORDERS, boxBorder);
        if (!chars) {
          throw new StyleError(`Unknown box border: ${String(boxBorder)}`);
        }
        const lines = text.split('\n');
        const widths = lines.map(displayWidth);
        const contentWidth = Math.max(...widths);
        const width = contentWidth + boxPadding * 2;
        const pad = ' '.repeat(boxPadding);

        const top = `${chars.tl}${chars.h.repeat(width)}${chars.tr}`;
        const middle = lines.map((line, i) => {
          // Pad by display width: escape codes take no columns, CJK/emoji take two
          const paddedLine = pad + line + ' '.repeat(contentWidth - widths[i]!) + pad;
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
      registerPluginApi(kernel, 'box', (text: string, opts?: BoxOptions) =>
        draw(String(text), opts)
      );

      k.on('style:box', (data) => {
        const { text, ...opts } = data as { text: string } & BoxOptions;
        return draw(text, opts);
      });
    },
  };
}

// SGR escape codes (colors, modifiers) occupy no terminal columns.
// eslint-disable-next-line no-control-regex
const ANSI_SGR = /\x1b\[[0-9;]*m/g;
// Zero-width: combining marks, variation selectors, zero-width joiner/space.
const ZERO_WIDTH = /^(?:\p{Mn}|\p{Me}|\p{Variation_Selector}|[\u200b-\u200f])$/u;
// Double-width: emoji presentation and East Asian wide/fullwidth ranges.
const WIDE =
  /^(?:\p{Emoji_Presentation}|[\u1100-\u115f\u2e80-\u303e\u3041-\u33ff\u3400-\u4dbf\u4e00-\u9fff\ua000-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]|[\u{20000}-\u{3fffd}])$/u;

/** Terminal columns a line occupies, measured per grapheme (👨‍👩‍👧, 🇹🇷 and 👍🏽 are 2). */
function displayWidth(line: string): number {
  let width = 0;
  for (const grapheme of splitGraphemes(line.replace(ANSI_SGR, ''))) {
    // The widest code point decides; zero-width marks and joiners add nothing
    let columns = 0;
    for (const ch of grapheme) {
      if (!ZERO_WIDTH.test(ch)) columns = Math.max(columns, WIDE.test(ch) ? 2 : 1);
    }
    // VS16 asks for emoji presentation (❤️), which terminals draw two columns wide
    width += columns === 1 && grapheme.includes('\ufe0f') ? 2 : columns;
  }
  return width;
}
