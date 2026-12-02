import type { Plugin, PigmentContext, PigmentKernel, Pigment } from '../../types.js';
import { MODIFIER_NAMES, COLOR_NAMES, BACKGROUND_COLOR_NAMES } from '../../constants.js';
import { StyleError } from '../../errors.js';
import { createProxyPigment } from '../../core/proxy.js';
import { getRoot, registerPluginApi } from '../../core/plugin-api.js';

const STYLE_NAMES = new Set<string>([...MODIFIER_NAMES, ...COLOR_NAMES, ...BACKGROUND_COLOR_NAMES]);

/** `{style.chain text}` with no braces inside (innermost blocks first). */
const BLOCK = /\{([A-Za-z]\w*(?:\.[A-Za-z]\w*)*) ([^{}]*)\}/g;
/** Stand-in for an interpolated value or an already styled block. */
const TOKEN = /\uE000(\d+)\uE001/g;

/**
 * Render a tagged template: `{red text}` and `{bold.red text}` blocks are
 * styled with the instance (blocks may nest); interpolated values are inserted
 * as-is and never parsed as blocks.
 */
export function renderTemplate(
  root: Pigment,
  strings: TemplateStringsArray,
  values: unknown[]
): string {
  const parts: string[] = values.map((value) => String(value));
  const token = (index: number): string => `\uE000${index}\uE001`;
  // A token in the literal text itself (U+E000…U+E001 typed by the caller) can
  // point past `parts`; String() keeps replace()'s coercion of that to "undefined".
  const restore = (text: string): string =>
    text.replace(TOKEN, (_match, index: string) => String(parts[Number(index)]));

  let source = '';
  for (let i = 0; i < strings.length; i++) {
    source += strings[i];
    if (i < values.length) {
      source += token(i);
    }
  }

  let previous: string;
  do {
    previous = source;
    source = source.replace(BLOCK, (_match, chain: string, text: string) => {
      let styler: Pigment = root;
      for (const name of chain.split('.')) {
        if (!STYLE_NAMES.has(name)) {
          throw new StyleError(`Unknown style in template: ${name}`);
        }
        // STYLE_NAMES holds only style names the instance defines
        styler = (styler as unknown as Record<string, Pigment>)[name]!;
      }
      parts.push(styler(restore(text)));
      return token(parts.length - 1);
    });
  } while (source !== previous);

  return restore(source);
}

/**
 * Optional plugin that provides tagged template literal syntax.
 *
 * @example
 * ```typescript
 * import { createPigment } from '@oxog/pigment';
 * import { templatePlugin } from '@oxog/pigment/plugins';
 *
 * const pigment = createPigment({
 *   plugins: [templatePlugin()]
 * });
 *
 * console.log(pigment.template`{red Error:} {bold ${name}} has {yellow ${count}} issues`);
 * console.log(pigment.template`{bold.red CRITICAL:} {dim system {underline failure}}`);
 * ```
 */
export function templatePlugin(): Plugin<PigmentContext> {
  return {
    name: 'template',
    version: '1.0.0',

    install(kernel) {
      const k = kernel as PigmentKernel;

      k.updateContext({
        template: {
          enabled: true,
        },
      } as Partial<PigmentContext>);

      // Instance method: pigment.template`{red text} ...`
      registerPluginApi(kernel, 'template', (strings: TemplateStringsArray, ...values: unknown[]) =>
        renderTemplate(getRoot(kernel) ?? createProxyPigment(k), strings, values)
      );

      k.on('style:template', (data) => {
        const { strings, values } = data as { strings: TemplateStringsArray; values: unknown[] };
        let result = '';

        for (let i = 0; i < strings.length; i++) {
          result += strings[i];

          if (i < values.length) {
            const value = values[i];

            if (typeof value === 'string') {
              const match = value.match(/^\{(.+)\}(.*)$/);
              if (match) {
                // Groups are guaranteed: (.+) requires 1+ chars, (.*) captures 0+ chars
                const [, styleExpression, text] = match as [string, string, string];
                result += parseStyleExpression(styleExpression, text, k);
              } else {
                result += value;
              }
            } else {
              result += String(value);
            }
          }
        }

        return result;
      });
    },
  };
}

function parseStyleExpression(expression: string, text: string, kernel: PigmentKernel): string {
  const parts = expression.split('.');
  let current: unknown = kernel.getContext();

  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return text;
    }
  }

  if (typeof current === 'function') {
    const style = current as (value: string) => string;
    return style(text);
  }

  return text;
}
