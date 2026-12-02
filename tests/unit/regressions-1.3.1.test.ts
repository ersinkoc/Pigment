/**
 * Regression tests for fixes after 1.3.0. Each block failed against 1.3.0.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createPigment, detectColorSupport, resetColorSupportCache } from '../../src/index';
import { gradientPlugin, boxPlugin } from '../../src/plugins/index';
import { splitGraphemes } from '../../src/utils/graphemes';
import { reopenNested } from '../../src/core/styler';
import type { PigmentKernel } from '../../src/types';

const ESC = '\x1b[';
// eslint-disable-next-line no-control-regex -- splits on ANSI escape codes
const pieces = (s: string) => s.split(/\x1b\[[0-9;]*m/).filter(Boolean);

describe('gradient and rainbow keep graphemes whole', () => {
  it('colors ZWJ sequences and flags as one character (was: split into code points)', () => {
    const p = createPigment({ level: 3, forceColor: true, plugins: [gradientPlugin()] });
    expect(pieces(p.gradient('#ff0000', '#0000ff')('👨‍👩‍👧x'))).toEqual(['👨‍👩‍👧', 'x']);
    expect(pieces(p.rainbow('🇹🇷é'))).toEqual(['🇹🇷', 'é']);
  });

  it('the style:gradient / style:rainbow handlers do too (was: split into lone surrogates)', () => {
    const handlers = new Map<string, (data: unknown) => string>();
    const kernel = {
      updateContext: () => undefined,
      getContext: () => ({ level: 3 }),
      on: (event: string, handler: (data: unknown) => string) => {
        handlers.set(event, handler);
      },
    } as unknown as PigmentKernel;
    gradientPlugin().install(kernel);
    expect(
      pieces(handlers.get('style:gradient')!({ start: '#ff0000', end: '#0000ff', text: 'a😀' }))
    ).toEqual(['a', '😀']);
    expect(pieces(handlers.get('style:rainbow')!({ text: '😀👍🏽' }))).toEqual(['😀', '👍🏽']);
  });

  it('falls back to code points without Intl.Segmenter', () => {
    vi.stubGlobal('Intl', { ...Intl, Segmenter: undefined });
    try {
      expect(splitGraphemes('a😀')).toEqual(['a', '😀']);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('chained styles that share a close code', () => {
  it('re-open in chain order inside nested text (was: red.blue continued red)', () => {
    const p = createPigment({ level: 3, forceColor: true });
    const nested = `a${p.green('b')}c`;
    const expected = `${ESC}31m${ESC}34ma${ESC}32mb${ESC}39m${ESC}31m${ESC}34mc${ESC}39m${ESC}39m`;
    expect(p.red.blue(nested)).toBe(expected);
    expect(p.builder.red().blue().paint(nested)).toBe(expected);
    expect(reopenNested('ab', [{ name: 'x', code: 0, type: 'color', open: 'X', close: '' }])).toBe(
      'ab'
    );
  });
});

describe('color-support cache', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    resetColorSupportCache();
  });

  it('is shared with separately loaded copies of the module (was: one cache per entry point)', async () => {
    vi.stubEnv('FORCE_COLOR', '0');
    resetColorSupportCache();
    expect(detectColorSupport().level).toBe(0);
    vi.resetModules();
    const copy = await import('../../src/utils/color-support');
    expect(copy.detectColorSupport).not.toBe(detectColorSupport);
    vi.stubEnv('FORCE_COLOR', '2');
    copy.resetColorSupportCache();
    expect(detectColorSupport().level).toBe(2);
  });
});

describe('box() measures graphemes', () => {
  it('counts ZWJ sequences, flags and skin tones as two columns (was: one per code point)', () => {
    const p = createPigment({ level: 0, plugins: [boxPlugin()] });
    expect(p.box('👨‍👩‍👧\nab')).toBe('┌────┐\n│ 👨‍👩‍👧 │\n│ ab │\n└────┘');
    expect(p.box('🇹🇷\nab')).toBe('┌────┐\n│ 🇹🇷 │\n│ ab │\n└────┘');
    expect(p.box('👍🏽\nab')).toBe('┌────┐\n│ 👍🏽 │\n│ ab │\n└────┘');
    expect(p.box('❤️\nab')).toBe('┌────┐\n│ ❤️ │\n│ ab │\n└────┘');
    expect(p.box('e\u0301\nab')).toBe('┌────┐\n│ e\u0301  │\n│ ab │\n└────┘');
  });
});
