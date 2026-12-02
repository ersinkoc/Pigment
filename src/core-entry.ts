/**
 * `@oxog/pigment/core`: the standalone stylers without the plugin kernel.
 *
 * For libraries that only need basic terminal colors (a logger, a CLI) and do
 * not want to ship the micro-kernel that `createPigment()` is built on. The
 * stylers follow the detected color support (FORCE_COLOR, NO_COLOR, TTY), nest
 * like `pigment.red(...)` and compose with `compose()`:
 *
 * ```typescript
 * import { red, bold, compose } from '@oxog/pigment/core';
 * console.log(compose(bold, red)('Error!'));
 * ```
 *
 * The detected color support is cached once per process for all entry points:
 * `resetColorSupportCache()` from any of them resets it for all.
 */
export {
  bold,
  dim,
  italic,
  underline,
  strikethrough,
  inverse,
  hidden,
  reset,
  black,
  red,
  green,
  yellow,
  blue,
  magenta,
  cyan,
  white,
  blackBright,
  redBright,
  greenBright,
  yellowBright,
  blueBright,
  magentaBright,
  cyanBright,
  whiteBright,
  gray,
  grey,
  bgBlack,
  bgRed,
  bgGreen,
  bgYellow,
  bgBlue,
  bgMagenta,
  bgCyan,
  bgWhite,
  bgBlackBright,
  bgRedBright,
  bgGreenBright,
  bgYellowBright,
  bgBlueBright,
  bgMagentaBright,
  bgCyanBright,
  bgWhiteBright,
  bgGray,
  bgGrey,
  compose,
} from './core/composer.js';
export {
  detectColorSupport,
  supportsColor,
  resetColorSupportCache,
} from './utils/color-support.js';
export { hexToRgb, validateHex } from './utils/hex-to-rgb.js';
export { hslToRgb } from './utils/hsl-to-rgb.js';
export { rgbToAnsi256 } from './utils/rgb-to-ansi256.js';
export type { Styler, ColorSupport } from './types.js';
