import type { PigmentKernel, Pigment, Style } from '../types.js';
import type { Plugin, PigmentContext } from '../types.js';
import {
  generateModifierCode,
  generateColorCode,
  generateAnsi256CodeForLevel,
  generateRgbCodeForLevel,
} from './ansi.js';
import { reopenNested } from './styler.js';
import {
  MODIFIER_NAMES,
  COLOR_NAMES,
  BACKGROUND_COLOR_NAMES,
  EXTENDED_COLOR_METHODS,
} from '../constants.js';
import {
  getPluginApi,
  getRoot,
  installPlugin,
  isPluginApiName,
  missingPluginApi,
} from './plugin-api.js';

const proxyCache = new WeakMap<object, Pigment>();

/** Every name the `get` trap answers for any instance (`in` reports these). */
const INSTANCE_NAMES: ReadonlySet<string> = new Set<string>([
  'level',
  'supportsColor',
  'visible',
  'use',
  ...MODIFIER_NAMES,
  ...COLOR_NAMES,
  ...BACKGROUND_COLOR_NAMES,
  ...EXTENDED_COLOR_METHODS,
]);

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

      if (MODIFIER_NAMES.some((name) => name === prop)) {
        const modifierStyle = generateModifierCode(prop);
        return createProxyPigment(kernel, [...styles, modifierStyle]);
      }

      if (
        COLOR_NAMES.some((name) => name === prop) ||
        BACKGROUND_COLOR_NAMES.some((name) => name === prop)
      ) {
        const background = prop.startsWith('bg');
        const colorName = background ? prop.slice(2) : prop;
        const colorStyle = generateColorCode(colorName, background);
        return createProxyPigment(kernel, [...styles, colorStyle]);
      }

      if (EXTENDED_COLOR_METHODS.some((name) => name === prop)) {
        if (prop === 'ansi256' || prop === 'bgAnsi256') {
          return (code: number) => {
            const background = prop === 'bgAnsi256';
            const ansi256Style = generateAnsi256CodeForLevel(code, background, ctx.level);
            return createProxyPigment(kernel, [...styles, ansi256Style]);
          };
        }

        if (prop === 'rgb' || prop === 'bgRgb') {
          return (r: number, g: number, b: number) => {
            const background = prop === 'bgRgb';
            const rgbStyle = generateRgbCodeForLevel(r, g, b, background, ctx.level);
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
            const rgbStyle = generateRgbCodeForLevel(r, g, b, background, ctx.level);
            return createProxyPigment(kernel, [...styles, rgbStyle]);
          };
        }

        // The last extended method: the condition is always true here.
        /* v8 ignore else */
        if (prop === 'hsl' || prop === 'bgHsl') {
          return (h: number, s: number, l: number) => {
            const background = prop === 'bgHsl';
            const hslToRgb = ctx.utils?.hslToRgb;
            if (!hslToRgb) {
              throw new Error('hslToRgb utility not available');
            }
            const { r, g, b } = hslToRgb(h, s, l);
            const rgbStyle = generateRgbCodeForLevel(r, g, b, background, ctx.level);
            return createProxyPigment(kernel, [...styles, rgbStyle]);
          };
        }
      }

      if (prop === 'visible') {
        const colorSupport = ctx.colorSupport;
        // visible: show text (with the chained styles) only when colors are
        // supported, otherwise an empty string
        return (text: string) =>
          colorSupport.level > 0 ? applyStyles(String(text), styles, ctx.level) : '';
      }

      if (prop === 'use') {
        // Install a plugin on this instance; returns the instance for chaining.
        return (plugin: Plugin<PigmentContext>) => {
          installPlugin(kernel, plugin);
          return getRoot(kernel) ?? createProxyPigment(kernel);
        };
      }

      if (isPluginApiName(prop)) {
        // Methods added by optional plugins (gradient, theme, success, box, ...)
        return getPluginApi(kernel, prop) ?? missingPluginApi(prop);
      }

      return Reflect.get(target, prop);
    },

    // `'red' in pigment`: true for what `get` provides, and for a plugin method
    // once its plugin is installed.
    has(target: Pigment, prop: string | symbol): boolean {
      if (typeof prop === 'string') {
        if (INSTANCE_NAMES.has(prop)) return true;
        if (isPluginApiName(prop)) return getPluginApi(kernel, prop) !== undefined;
      }
      return Reflect.has(target, prop);
    },

    apply(_target: Pigment, _thisArg: unknown, argArray: unknown[]): unknown {
      // The callable builder follows JavaScript string coercion for untyped JS callers.
      // eslint-disable-next-line @typescript-eslint/no-base-to-string
      const text = String(argArray[0] ?? '');
      return applyStyles(text, styles, kernel.getContext().level);
    },
  };

  // The function body is never executed because the apply trap intercepts all calls
  // We just need a callable target for the Proxy
  /* v8 ignore next */
  const pigment = new Proxy((() => '') as unknown as Pigment, handler);

  proxyCache.set(pigment, pigment);
  return pigment;
}

function applyStyles(text: string, styles: Style[], level: number | undefined): string {
  // Level 0 (noColor, NO_COLOR, no TTY): plain text, like chalk.
  if (styles.length === 0 || text === '' || level === 0) {
    return text;
  }

  const open = styles.map((style) => style.open).join('');
  const close = [...styles]
    .reverse()
    .map((style) => style.close)
    .join('');

  // Nested styles: re-open the chain where inner text closes one of its styles
  const result = reopenNested(text, styles);

  return `${open}${result}${close}`;
}
