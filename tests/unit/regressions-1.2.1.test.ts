/**
 * Regression tests for fixes after 1.2.0. Each block failed against 1.2.0.
 */
import { describe, it, expect } from 'vitest';
import { createPigment, red, blue, bold, dim, compose } from '../../src/index';
import * as core from '../../src/core-entry';
import { gradientPlugin, boxPlugin } from '../../src/plugins/index';

const ESC = '\x1b[';
const LONE_SURROGATE = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/;

describe('gradient() and rainbow() keep astral characters whole', () => {
  it('colors emoji as one character (was: split into lone surrogates)', () => {
    const p = createPigment({ level: 3, forceColor: true, plugins: [gradientPlugin()] });
    const g = p.gradient('#ff0000', '#0000ff')('a😀b');
    expect(LONE_SURROGATE.test(g)).toBe(false);
    expect(g).toBe(
      `${ESC}38;2;255;0;0ma${ESC}39m${ESC}38;2;142;0;113m😀${ESC}39m${ESC}38;2;0;0;255mb${ESC}39m`
    );
    expect(p.rainbow('😀')).toBe(`${ESC}38;2;255;0;0m😀${ESC}39m`);
    expect(p.gradient('#ff0000', '#0000ff')('')).toBe('');
  });
});

describe('box() aligns styled and wide text', () => {
  const p = createPigment({ level: 3, forceColor: true, plugins: [boxPlugin()] });

  it('ignores escape codes when measuring (was: border too wide)', () => {
    expect(p.box(`${p.red('hi')}\nhello`)).toBe(
      `┌───────┐\n│ ${ESC}31mhi${ESC}39m    │\n│ hello │\n└───────┘`
    );
  });

  it('counts CJK and emoji as two columns, combining marks as zero', () => {
    expect(p.box('日本\nabcd')).toBe('┌──────┐\n│ 日本 │\n│ abcd │\n└──────┘');
    expect(p.box('😀\nab')).toBe('┌────┐\n│ 😀 │\n│ ab │\n└────┘');
    expect(p.box('é\nab')).toBe('┌────┐\n│ é  │\n│ ab │\n└────┘');
  });
});

describe('standalone stylers restore the outer style after a nested one', () => {
  it('re-opens red after blue and bold after dim (was: rest of the text unstyled)', () => {
    const p = createPigment({ level: 3, forceColor: true });
    expect(red(`a${blue('b')}c`)).toBe(p.red(`a${p.blue('b')}c`));
    expect(red(`a${blue('b')}c`)).toBe(`${ESC}31ma${ESC}34mb${ESC}39m${ESC}31mc${ESC}39m`);
    expect(bold(`a${dim('b')}c`)).toBe(`${ESC}1ma${ESC}2mb${ESC}22m${ESC}1mc${ESC}22m`);
    expect(compose(bold, red)('x')).toBe(`${ESC}31m${ESC}1mx${ESC}22m${ESC}39m`);
  });
});

describe('@oxog/pigment/core entry', () => {
  it('exports the standalone stylers and detection, without createPigment', () => {
    expect(core.red).toBe(red);
    expect(core.compose(core.bold, core.red)('x')).toBe(compose(bold, red)('x'));
    expect(core.detectColorSupport(2).has256).toBe(true);
    expect(core.hexToRgb('#ff0000')).toEqual({ r: 255, g: 0, b: 0 });
    expect('createPigment' in core).toBe(false);
  });
});
