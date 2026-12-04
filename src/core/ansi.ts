import {
  ANSI_MODIFIERS,
  ANSI_FOREGROUND_COLORS,
  ANSI_FOREGROUND_BRIGHT_COLORS,
  ANSI_BACKGROUND_COLORS,
  ANSI_BACKGROUND_BRIGHT_COLORS,
} from '../constants.js';
import type { Style } from '../types.js';
import { StyleError } from '../errors.js';
import { rgbToAnsi256 } from '../utils/rgb-to-ansi256.js';

export function generateModifierCode(name: string): Style {
  const modifier = ANSI_MODIFIERS[name as keyof typeof ANSI_MODIFIERS];
  if (!modifier) {
    throw new StyleError(`Unknown modifier: ${name}`);
  }

  return {
    name,
    code: -1,
    open: modifier.open,
    close: modifier.close,
    type: 'modifier',
  };
}

export function generateColorCode(name: string, background = false): Style {
  // Handle gray/grey aliases - they map to blackBright
  // Use toLowerCase for case-insensitive comparison since proxy passes capitalized names
  let normalizedName = name;
  const lowerName = name.toLowerCase();
  if (lowerName === 'gray' || lowerName === 'grey') {
    normalizedName = 'blackBright';
  } else if (lowerName === 'bggray' || lowerName === 'bggrey') {
    normalizedName = 'bgBlackBright';
  }

  const foregroundColors = { ...ANSI_FOREGROUND_COLORS, ...ANSI_FOREGROUND_BRIGHT_COLORS };
  const backgroundColors = { ...ANSI_BACKGROUND_COLORS, ...ANSI_BACKGROUND_BRIGHT_COLORS };

  // Normalize the lookup name for background colors
  let lookupName = normalizedName;
  if (background && !normalizedName.startsWith('bg')) {
    // Convert 'red' to 'bgRed', 'redBright' to 'bgRedBright'
    lookupName = 'bg' + normalizedName.charAt(0).toUpperCase() + normalizedName.slice(1);
  }

  const allColors: Record<string, number> = background ? backgroundColors : foregroundColors;
  const code = allColors[lookupName];

  if (code === undefined) {
    throw new StyleError(`Unknown color: ${name}`);
  }

  const closeCode = background ? 49 : 39;

  return {
    name,
    code,
    open: `\x1b[${code}m`,
    close: `\x1b[${closeCode}m`,
    type: 'color',
    background,
  };
}

export function generateAnsi256Code(value: number, background = false): Style {
  // Written as `!(in range)` so NaN is rejected too.
  if (!(value >= 0 && value <= 255)) {
    throw new StyleError(`ANSI 256 code must be between 0 and 255, got ${value}`);
  }
  // A fractional index is rounded, like rgb() channels: SGR parameters are integers
  const code = Math.round(value);

  const prefix = background ? 48 : 38;
  const closeCode = background ? 49 : 39;

  return {
    name: `ansi256(${code})`,
    code,
    open: `\x1b[${prefix};5;${code}m`,
    close: `\x1b[${closeCode}m`,
    type: 'color',
    background,
  };
}

export function generateRgbCode(r: number, g: number, b: number, background = false): Style {
  // Written as `!(in range)` so NaN is rejected too.
  if (!(r >= 0 && r <= 255 && g >= 0 && g <= 255 && b >= 0 && b <= 255)) {
    throw new StyleError(`RGB values must be between 0 and 255, got (${r}, ${g}, ${b})`);
  }

  const prefix = background ? 48 : 38;
  const closeCode = background ? 49 : 39;

  return {
    name: `rgb(${r}, ${g}, ${b})`,
    code: -1,
    // SGR parameters are integers: a fractional channel would make the sequence malformed.
    open: `\x1b[${prefix};2;${Math.round(r)};${Math.round(g)};${Math.round(b)}m`,
    close: `\x1b[${closeCode}m`,
    type: 'color',
    background,
  };
}

export function generateResetCode(): string {
  return '\x1b[0m';
}

/**
 * Convert an ANSI 256 palette index to the closest basic (16-color) SGR code
 * (30–37 / 90–97). Same algorithm as chalk's ansi-styles.
 */
export function ansi256ToAnsi16(code: number): number {
  if (code < 8) {
    return 30 + code;
  }

  if (code < 16) {
    return 90 + (code - 8);
  }

  let red: number;
  let green: number;
  let blue: number;

  if (code >= 232) {
    red = ((code - 232) * 10 + 8) / 255;
    green = red;
    blue = red;
  } else {
    const index = code - 16;
    const remainder = index % 36;
    red = Math.floor(index / 36) / 5;
    green = Math.floor(remainder / 6) / 5;
    blue = (remainder % 6) / 5;
  }

  const value = Math.max(red, green, blue) * 2;
  if (value === 0) {
    return 30;
  }

  let result = 30 + ((Math.round(blue) << 2) | (Math.round(green) << 1) | Math.round(red));
  if (value === 2) {
    result += 60;
  }

  return result;
}

/** Color level used when a context does not say (plain kernels in tests). */
function effectiveLevel(level: number | undefined): number {
  return level ?? 3;
}

/** A basic 16-color style for a palette index. */
function ansi16Style(name: string, paletteCode: number, background: boolean): Style {
  const code = ansi256ToAnsi16(paletteCode) + (background ? 10 : 0);
  return {
    name,
    code,
    open: `\x1b[${code}m`,
    close: `\x1b[${background ? 49 : 39}m`,
    type: 'color',
    background,
  };
}

/**
 * ANSI 256 style for the given color level: unchanged at level 2+, the closest
 * basic color at level 1.
 */
export function generateAnsi256CodeForLevel(
  code: number,
  background: boolean,
  level: number | undefined
): Style {
  const style = generateAnsi256Code(code, background);
  if (effectiveLevel(level) >= 2) {
    return style;
  }
  return ansi16Style(style.name, style.code, background);
}

/**
 * RGB style for the given color level: 24-bit at level 3, the closest ANSI 256
 * color at level 2, the closest basic color at level 1.
 */
export function generateRgbCodeForLevel(
  r: number,
  g: number,
  b: number,
  background: boolean,
  level: number | undefined
): Style {
  const style = generateRgbCode(r, g, b, background);
  const effective = effectiveLevel(level);
  if (effective >= 3) {
    return style;
  }

  const paletteCode = rgbToAnsi256(r, g, b);
  if (effective === 2) {
    return { ...generateAnsi256Code(paletteCode, background), name: style.name };
  }
  return ansi16Style(style.name, paletteCode, background);
}

/**
 * Wrap text in an RGB color for the given level; plain text at level 0.
 */
export function paintRgb(
  text: string,
  rgb: { r: number; g: number; b: number },
  background: boolean,
  level: number | undefined
): string {
  if (level === 0 || text === '') {
    return text;
  }
  const style = generateRgbCodeForLevel(rgb.r, rgb.g, rgb.b, background, level);
  return `${style.open}${text}${style.close}`;
}
