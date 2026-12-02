import type { ColorSupport, Pigment } from '../types.js';
import { createPigment } from './factory.js';
import { detectColorSupport } from '../utils/color-support.js';
import { MODIFIER_NAMES, COLOR_NAMES, BACKGROUND_COLOR_NAMES } from '../constants.js';

type ColorLevel = 0 | 1 | 2 | 3;

/** Style names available as chainable properties, like chalk's. */
type ChalkStyleName =
  | (typeof MODIFIER_NAMES)[number]
  | (typeof COLOR_NAMES)[number]
  | (typeof BACKGROUND_COLOR_NAMES)[number];

/**
 * Chalk-compatible styler. Every style is a chainable, callable property
 * (`chalk.red.bold('x')`), and setting `level` changes the output like chalk.
 */
// The interface adds the style getters defined on the prototype below.
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging, @typescript-eslint/no-empty-object-type
export interface Chalk extends Record<ChalkStyleName, Pigment> {}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
export class Chalk {
  supportsColor: ColorSupport;
  private currentLevel: ColorLevel;
  private pigment: ReturnType<typeof createPigment>;

  constructor(options?: { level?: ColorLevel }) {
    const colorSupport = detectColorSupport(options?.level);
    this.currentLevel = options?.level ?? colorSupport.level;
    this.supportsColor = colorSupport;
    this.pigment = createPigment({ level: this.currentLevel });
  }

  /** Color level (0-3). Setting it changes the output of every style. */
  get level(): ColorLevel {
    return this.currentLevel;
  }

  set level(level: ColorLevel) {
    this.currentLevel = level;
    this.pigment = createPigment({ level });
  }

  /** Like chalk: returns the text only when colors are enabled, otherwise ''. */
  visible(text: string): string {
    return this.currentLevel > 0 ? text : '';
  }

  rgb(r: number, g: number, b: number): Pigment {
    return this.pigment.rgb(r, g, b);
  }

  bgRgb(r: number, g: number, b: number): Pigment {
    return this.pigment.bgRgb(r, g, b);
  }

  hex(color: string): Pigment {
    return this.pigment.hex(color);
  }

  bgHex(color: string): Pigment {
    return this.pigment.bgHex(color);
  }

  ansi256(code: number): Pigment {
    return this.pigment.ansi256(code);
  }

  bgAnsi256(code: number): Pigment {
    return this.pigment.bgAnsi256(code);
  }
}

for (const name of [...MODIFIER_NAMES, ...COLOR_NAMES, ...BACKGROUND_COLOR_NAMES]) {
  Object.defineProperty(Chalk.prototype, name, {
    configurable: true,
    enumerable: false,
    get(this: Chalk) {
      return (this as unknown as { pigment: Pigment }).pigment[name];
    },
  });
}
