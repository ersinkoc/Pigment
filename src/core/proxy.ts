import type { PigmentKernel, Pigment, Style } from '../types.js';
import { generateModifierCode, generateColorCode, generateAnsi256Code, generateRgbCode } from './ansi.js';
import { MODIFIER_NAMES, COLOR_NAMES, BACKGROUND_COLOR_NAMES, EXTENDED_COLOR_METHODS } from '../constants.js';

const proxyCache = new WeakMap<object, Pigment>();

/**
 * Creates a Proxy-based Pigment instance for chainable API.
 *
 * @example
 * ```typescript
 * const pigment = createProxyPigment(kernel);
 * pigment.bold.red('Error!');
 * pigment.italic.blue.bgWhite('Info');
 * ```
 */
export function createProxyPigment(kernel: PigmentKernel, styles: Style[] = []): Pigment {
  const handler = {
    get(target: Pigment, prop: string): unknown {
      const ctx = kernel.getContext();

      if (prop === 'level') {
        return ctx.level;
      }

      if (prop === 'supportsColor') {
        return ctx.colorSupport;
      }

      if (MODIFIER_NAMES.some(name => name === prop)) {
        const modifierStyle = generateModifierCode(prop);
        return createProxyPigment(kernel, [...styles, modifierStyle]);
      }

      if (COLOR_NAMES.some(name => name === prop) || BACKGROUND_COLOR_NAMES.some(name => name === prop)) {
        const background = prop.startsWith('bg');
        const colorName = background ? prop.slice(2) : prop;
        const colorStyle = generateColorCode(colorName, background);
        return createProxyPigment(kernel, [...styles, colorStyle]);
      }

      if (EXTENDED_COLOR_METHODS.some(name => name === prop)) {
        if (prop === 'ansi256' || prop === 'bgAnsi256') {
          return (code: number) => {
            const background = prop === 'bgAnsi256';
            const ansi256Style = generateAnsi256Code(code, background);
            return createProxyPigment(kernel, [...styles, ansi256Style]);
          };
        }

        if (prop === 'rgb' || prop === 'bgRgb') {
          return (r: number, g: number, b: number) => {
            const background = prop === 'bgRgb';
            const rgbStyle = generateRgbCode(r, g, b, background);
            return createProxyPigment(kernel, [...styles, rgbStyle]);
          };
        }

        if (prop === 'hex' || prop === 'bgHex') {
          return (color: string) => {
            const background = prop === 'bgHex';
            const hexToRgb = ctx.utils?.hexToRgb;
            if (!hexToRgb) {
              throw new Error('hexToRgb utility not available');
            }
            // hexToRgb throws ColorError if invalid, no null check needed
            const { r, g, b } = hexToRgb(color);
            const rgbStyle = generateRgbCode(r, g, b, background);
            return createProxyPigment(kernel, [...styles, rgbStyle]);
          };
        }

        if (prop === 'hsl' || prop === 'bgHsl') {
          return (h: number, s: number, l: number) => {
            const background = prop === 'bgHsl';
            const hslToRgb = ctx.utils?.hslToRgb;
            if (!hslToRgb) {
              throw new Error('hslToRgb utility not available');
            }
            const { r, g, b } = hslToRgb(h, s, l);
            const rgbStyle = generateRgbCode(r, g, b, background);
            return createProxyPigment(kernel, [...styles, rgbStyle]);
          };
        }
      }

      if (prop === 'visible') {
        const colorSupport = ctx.colorSupport;
        // visible: show text (with the chained styles) only when colors are
        // supported, otherwise an empty string
        return (text: string) => (colorSupport.level > 0 ? applyStyles(String(text), styles) : '');
      }

      return Reflect.get(target, prop);
    },

    apply(_target: Pigment, _thisArg: unknown, argArray: unknown[]): unknown {
      // The callable builder follows JavaScript string coercion for untyped JS callers.
      // eslint-disable-next-line @typescript-eslint/no-base-to-string
      const text = String(argArray[0] ?? '');
      return applyStyles(text, styles);
    }
  };

  // The function body is never executed because the apply trap intercepts all calls
  // We just need a callable target for the Proxy
  const pigment = new Proxy((() => '') as unknown as Pigment, handler);

  proxyCache.set(pigment, pigment);
  return pigment;
}

function applyStyles(text: string, styles: Style[]): string {
  if (styles.length === 0 || text === '') {
    return text;
  }

  const open = styles.map((style) => style.open).join('');
  const close = [...styles].reverse().map((style) => style.close).join('');

  // Handle nested styles: replace inner reset codes with outer style reopeners
  // This fixes: red('Hata: ' + blue('Detay') + '!')
  // Where blue's \x1b[39m would kill red - we replace it with red's open code
  let result = text;
  for (const style of styles) {
    if (style.close) {
      // Replace the inner close codes with the outer open code
      // This restores the outer style after inner style ends
      result = result.split(style.close).join(style.close + style.open);
    }
  }

  return `${open}${result}${close}`;
}
