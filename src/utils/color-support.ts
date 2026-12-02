import type { ColorSupport } from '../types.js';
import { detectPlatform, hasTTY } from './platform.js';

// One cache per process, shared by every bundled copy of this module: the root,
// `/plugins` and `/core` entry points (ESM and CommonJS) are built separately,
// and resetColorSupportCache() from any of them must reset what all detected.
const CACHE_KEY = Symbol.for('@oxog/pigment.color-support');
type CacheHolder = typeof globalThis & { [CACHE_KEY]?: { value: ColorSupport | undefined } };

function cache(): { value: ColorSupport | undefined } {
  return ((globalThis as CacheHolder)[CACHE_KEY] ??= { value: undefined });
}

export function detectColorSupport(overrideLevel?: 0 | 1 | 2 | 3): ColorSupport {
  if (overrideLevel !== undefined) {
    const level = overrideLevel;
    return {
      level,
      hasBasic: level >= 1,
      has256: level >= 2,
      has16m: level >= 3,
    };
  }

  const cached = cache();
  if (cached.value) {
    return cached.value;
  }

  const platform = detectPlatform();

  if (platform.isBrowser) {
    // Browser console color support varies widely
    // Modern Chrome/Firefox/Edge support colors but not all do TrueColor
    // Default to level 1 (basic colors) - safer for mobile webviews and older browsers
    // Users can override with FORCE_COLOR or level option if they need more
    cached.value = {
      level: 1,
      hasBasic: true,
      has256: false,
      has16m: false,
    };
    return cached.value;
  }

  if (!platform.isNode) {
    cached.value = {
      level: 0,
      hasBasic: false,
      has256: false,
      has16m: false,
    };
    return cached.value;
  }

  const env = process.env;
  // FORCE_COLOR wins over NO_COLOR, matching Node.js itself.
  const forced = parseForceColor(env.FORCE_COLOR);
  if (forced !== undefined) {
    cached.value = toColorSupport(forced);
    return cached.value;
  }

  if (env.NO_COLOR) {
    cached.value = toColorSupport(0);
    return cached.value;
  }

  if ((!hasTTY() && !env.CI) || env.TERM === 'dumb') {
    cached.value = toColorSupport(0);
    return cached.value;
  }

  const term = env.TERM ?? '';
  const colorTerm = (env.COLORTERM ?? '').toLowerCase();
  if (
    colorTerm === 'truecolor' ||
    colorTerm === '24bit' ||
    term.includes('truecolor') ||
    term.includes('24bit')
  ) {
    cached.value = toColorSupport(3);
    return cached.value;
  }

  if (term.includes('256color')) {
    cached.value = toColorSupport(2);
    return cached.value;
  }

  cached.value = toColorSupport(1);
  return cached.value;
}

export function supportsColor(): ColorSupport {
  return detectColorSupport();
}

/**
 * Reset the cached color support detection.
 * Useful for testing when environment variables change. Resets the cache shared
 * by the root, `/plugins` and `/core` entry points.
 */
export function resetColorSupportCache(): void {
  cache().value = undefined;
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
