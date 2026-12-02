import { createKernel } from '@oxog/plugin';
import type { PigmentOptions, PigmentContext, PigmentEvents, PigmentInstance } from '../types.js';
import { createProxyPigment } from './proxy.js';
import { installPlugin, registerRoot } from './plugin-api.js';
import { BuilderPigment } from './builder.js';
import { detectColorSupport } from '../utils/color-support.js';
import { hexToRgb } from '../utils/hex-to-rgb.js';
import { hslToRgb } from '../utils/hsl-to-rgb.js';
import { rgbToAnsi256 } from '../utils/rgb-to-ansi256.js';
import { baseColorsPlugin } from '../plugins/core/base-colors.js';
import { modifiersPlugin } from '../plugins/core/modifiers.js';
import { ansi256Plugin } from '../plugins/core/ansi256.js';
import { trueColorPlugin } from '../plugins/core/true-color.js';
import { nestingPlugin } from '../plugins/core/nesting.js';
import { environmentPlugin } from '../plugins/core/environment.js';

/**
 * Creates a new Pigment instance using @oxog/plugin micro-kernel.
 *
 * @param options - Configuration options
 * @returns Pigment instance with chainable API
 *
 * @example
 * ```typescript
 * // Simple usage (all core plugins auto-loaded)
 * const pigment = createPigment();
 * console.log(pigment.red.bold('Error!'));
 *
 * // With configuration
 * const pigment = createPigment({
 *   level: 3,           // Color level (0-3)
 *   forceColor: true,   // Force colors
 * });
 *
 * // With optional plugins: they add methods to the instance
 * import { gradientPlugin, themePlugin } from '@oxog/pigment/plugins';
 *
 * const pigment = createPigment({
 *   plugins: [
 *     gradientPlugin(),
 *     themePlugin({ preset: 'monokai' })
 *   ]
 * });
 * pigment.gradient('#ff0000', '#0000ff')('Hello');
 * pigment.theme.keyword('const');
 * ```
 */
export function createPigment(options?: PigmentOptions): PigmentInstance {
  const colorSupport = detectColorSupport(options?.level);
  const noColor = options?.noColor ?? false;
  const forceColor = options?.forceColor ?? false;

  const level = noColor ? 0 : forceColor ? (options?.level ?? 3) : colorSupport.level;

  // Create kernel using @oxog/plugin
  const kernel = createKernel<PigmentContext, PigmentEvents>({
    context: {
      colorSupport: { ...colorSupport, level },
      level,
      enabled: level > 0,
      styles: new Map(),
      utils: {
        hexToRgb,
        hslToRgb,
        rgbToAnsi256,
        detectColorSupport,
        supportsColor: detectColorSupport,
      },
    },
  });

  // Register core plugins
  kernel.use(baseColorsPlugin());
  kernel.use(modifiersPlugin());
  kernel.use(ansi256Plugin());
  kernel.use(trueColorPlugin());
  kernel.use(nestingPlugin());
  kernel.use(environmentPlugin());

  // Register optional plugins
  if (options?.plugins) {
    for (const plugin of options.plugins) {
      installPlugin(kernel, plugin);
    }
  }

  // Wrap with Proxy for chainable API
  const pigment = createProxyPigment(kernel);
  registerRoot(kernel, pigment);

  // A new builder on every access: a builder collects styles as it is used, so
  // a shared one would leak styles from one paint() into the next.
  Object.defineProperty(pigment, 'builder', {
    get: () => new BuilderPigment(kernel),
    enumerable: false,
  });
  Object.defineProperty(pigment, 'level', { value: level, enumerable: true });
  Object.defineProperty(pigment, 'supportsColor', { value: colorSupport, enumerable: true });

  return pigment as PigmentInstance;
}
