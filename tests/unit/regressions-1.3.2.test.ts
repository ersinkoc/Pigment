/**
 * Regression tests for fixes after 1.3.1. Each block failed against 1.3.1.
 */
import { describe, it, expect, vi } from 'vitest';
import * as rootEntry from '../../src/index';
import { createPigment } from '../../src/index';
import { hslToRgb } from '../../src/utils/hsl-to-rgb';
import { THEME_PRESETS } from '../../src/constants';
import { PigmentError, PluginError } from '../../src/errors';
import { themePlugin, boxPlugin } from '../../src/plugins/index';

const hex = ({ r, g, b }: { r: number; g: number; b: number }) =>
  '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');

describe('hslToRgb matches CSS', () => {
  // The CSS Color 4 named colors and the hue table of its HSL section
  // (https://www.w3.org/TR/css-color-4/#the-hsl-notation): a browser computes
  // the same values for these hsl() notations.
  const css: [string, [number, number, number], string][] = [
    ['olive', [60, 100, 25], '#808000'],
    ['teal', [180, 100, 25], '#008080'],
    ['purple', [300, 100, 25], '#800080'],
    ['navy', [240, 100, 25], '#000080'],
    ['green', [120, 100, 25], '#008000'],
    ['maroon', [0, 100, 25], '#800000'],
    ['hsl(210 100% 50%)', [210, 100, 50], '#0080ff'],
    ['hsl(270 100% 50%)', [270, 100, 50], '#8000ff'],
    ['hsl(30 100% 50%)', [30, 100, 50], '#ff8000'],
    ['hsl(90 100% 50%)', [90, 100, 50], '#80ff00'],
    ['hsl(150 100% 50%)', [150, 100, 50], '#00ff80'],
    ['hsl(330 100% 50%)', [330, 100, 50], '#ff0080'],
    ['gray', [0, 0, 50], '#808080'],
  ];

  it.each(css)('%s (was: 127 where CSS has 128)', (_name, hsl, expected) => {
    expect(hex(hslToRgb(...hsl))).toBe(expected);
  });

  it('bgHsl(210, 100, 50) is rgb(0, 128, 255)', () => {
    const p = createPigment({ level: 3, forceColor: true });
    expect(p.bgHsl(210, 100, 50)('x')).toBe('\x1b[48;2;0;128;255mx\x1b[49m');
  });
});

describe('the monokai preset', () => {
  it('uses the Monokai palette (was: a copy of dracula)', () => {
    expect(THEME_PRESETS.monokai).not.toEqual(THEME_PRESETS.dracula);
    expect(THEME_PRESETS.monokai).toEqual({
      keyword: '#f92672',
      string: '#e6db74',
      number: '#ae81ff',
      comment: '#75715e',
      error: '#f92672',
      success: '#a6e22e',
      warning: '#fd971f',
      info: '#66d9ef',
    });
    const p = createPigment({
      level: 3,
      forceColor: true,
      plugins: [themePlugin({ preset: 'monokai' })],
    });
    expect(p.theme.keyword('const')).toBe('\x1b[38;2;249;38;114mconst\x1b[39m');
  });

  it('no two presets share the same colors', () => {
    const palettes = Object.values(THEME_PRESETS).map((colors) => JSON.stringify(colors));
    expect(new Set(palettes).size).toBe(palettes.length);
  });
});

describe('PluginError is exported from the root entry', () => {
  it('can be used with instanceof on errors from a missing plugin (was: not exported)', () => {
    const exports = rootEntry as Record<string, unknown>;
    expect(exports.PluginError).toBe(PluginError);
    expect(exports.PigmentError).toBe(PigmentError);
    expect(() => createPigment().box('x')).toThrow(rootEntry.PluginError);
    expect(() => createPigment().box('x')).toThrow(rootEntry.PigmentError);
  });
});

describe('error classes are shared by every copy of the module', () => {
  it('a PluginError from the /plugins bundle is instanceof the root export (was: a second class)', async () => {
    // The root and /plugins entries are bundled separately, each with a copy of
    // src/errors.ts: re-importing the module stands in for the second copy.
    vi.resetModules();
    const copy = await import('../../src/errors');
    expect(copy.PluginError).toBe(PluginError);
    expect(copy.PigmentError).toBe(PigmentError);
    expect(new copy.PluginError('boxPlugin', 'x')).toBeInstanceOf(rootEntry.PluginError);
  });
});

describe("'name' in pigment", () => {
  it('is true for every method and property the instance supports (was: false)', () => {
    const p = createPigment();
    for (const name of [
      'level',
      'supportsColor',
      'bold',
      'red',
      'bgBlueBright',
      'gray',
      'ansi256',
      'bgAnsi256',
      'rgb',
      'bgRgb',
      'hex',
      'bgHex',
      'hsl',
      'bgHsl',
      'visible',
      'use',
    ]) {
      expect(name in p, name).toBe(true);
      expect(name in p.bold.red, `bold.red.${name}`).toBe(true);
    }
  });

  it('is true for a plugin method only once its plugin is installed', () => {
    const p = createPigment();
    expect('box' in p).toBe(false);
    p.use(boxPlugin());
    expect('box' in p).toBe(true);
    expect('gradient' in p).toBe(false);
    expect('notAMethod' in p).toBe(false);
    expect(Symbol('x') in p).toBe(false);
    expect(Symbol.hasInstance in p).toBe(true); // from Function.prototype, as before
  });
});
