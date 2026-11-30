import type { ColorSupport } from '../types.js';
import { detectPlatform, hasTTY } from './platform.js';

let cachedColorSupport: ColorSupport | undefined;

export function detectColorSupport(overrideLevel?: 0 | 1 | 2 | 3): ColorSupport {
  if (overrideLevel !== undefined) {
    const level = overrideLevel;
    return {
      level,
      hasBasic: level >= 1,
      has256: level >= 2,
      has16m: level >= 3
    };
  }

  if (cachedColorSupport) {
    return cachedColorSupport;
  }

  const platform = detectPlatform();

  if (platform.isBrowser) {
    // Browser console color support varies widely
    // Modern Chrome/Firefox/Edge support colors but not all do TrueColor
    // Default to level 1 (basic colors) - safer for mobile webviews and older browsers
    // Users can override with FORCE_COLOR or level option if they need more
    cachedColorSupport = {
      level: 1,
      hasBasic: true,
      has256: false,
      has16m: false
    };
    return cachedColorSupport;
  }

  if (!platform.isNode) {
    cachedColorSupport = {
      level: 0,
      hasBasic: false,
      has256: false,
      has16m: false
    };
    return cachedColorSupport;
  }

  const env = process.env;
  // FORCE_COLOR wins over NO_COLOR, matching Node.js itself.
  const forced = parseForceColor(env.FORCE_COLOR);
  if (forced !== undefined) {
    cachedColorSupport = toColorSupport(forced);
    return cachedColorSupport;
  }

  if (env.NO_COLOR) {
    cachedColorSupport = toColorSupport(0);
    return cachedColorSupport;
  }

  if ((!hasTTY() && !env.CI) || env.TERM === 'dumb') {
    cachedColorSupport = toColorSupport(0);
    return cachedColorSupport;
  }

  const term = env.TERM ?? '';
  const colorTerm = (env.COLORTERM ?? '').toLowerCase();
  if (colorTerm === 'truecolor' || colorTerm === '24bit' || term.includes('truecolor') || term.includes('24bit')) {
    cachedColorSupport = toColorSupport(3);
    return cachedColorSupport;
  }

  if (term.includes('256color')) {
    cachedColorSupport = toColorSupport(2);
    return cachedColorSupport;
  }

  cachedColorSupport = toColorSupport(1);
  return cachedColorSupport;
}

export function supportsColor(): ColorSupport {
  return detectColorSupport();
}

/**
 * Reset the cached color support detection.
 * Useful for testing when environment variables change.
 */
export function resetColorSupportCache(): void {
  cachedColorSupport = undefined;
}

/**
 * Interprets FORCE_COLOR like Node.js: '', 'true' and unknown values mean
 * basic colors, 'false' disables colors, numbers select a level (0-3).
 * Returns undefined when the variable is not set.
 */
export function parseForceColor(value: string | undefined): 0 | 1 | 2 | 3 | undefined {
  if (value === undefined) return undefined;
  const normalized = value.trim().toLowerCase();
  if (normalized === '' || normalized === 'true') return 1;
  if (normalized === 'false') return 0;
  const level = Number.parseInt(normalized, 10);
  if (Number.isNaN(level)) return 1;
  return Math.max(0, Math.min(3, level)) as 0 | 1 | 2 | 3;
}

function toColorSupport(level: 0 | 1 | 2 | 3): ColorSupport {
  return { level, hasBasic: level >= 1, has256: level >= 2, has16m: level >= 3 };
}
