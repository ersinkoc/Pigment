/**
 * Regression tests for fixes after 1.3.4. Each block failed against 1.3.4.
 */
import { describe, it, expect } from 'vitest';
import { createKernel } from '@oxog/plugin';
import { createPigment } from '../../src/index';
import { themePlugin, pigmentPlugin, boxPlugin } from '../../src/plugins/index';
import { THEME_PRESETS } from '../../src/constants';

const INHERITED = ['constructor', 'toString', '__proto__'];

describe('names of Object.prototype members are not theme presets or box borders', () => {
  it('themePlugin() rejects them as unknown presets', () => {
    for (const name of INHERITED) {
      expect(() => themePlugin({ preset: name as never })).toThrow(`Unknown theme preset: ${name}`);
    }
  });

  it('pigmentPlugin() falls back to monokai for them', () => {
    for (const name of INHERITED) {
      const kernel = createKernel<Record<string, unknown>>({ context: {} });
      kernel.use(pigmentPlugin({ theme: name as never, level: 3 }));
      const context = kernel.getContext() as { ecosystem: { themeColors: unknown } };
      expect(context.ecosystem.themeColors).toBe(THEME_PRESETS.monokai);
    }
  });

  it('box() rejects them with StyleError (was: TypeError)', () => {
    const p = createPigment({ level: 0, plugins: [boxPlugin()] });
    for (const name of INHERITED) {
      expect(() => p.box('x', { border: name as never })).toThrow(`Unknown box border: ${name}`);
    }
    expect(p.box('x', { border: 'double' })).toBe('╔═══╗\n║ x ║\n╚═══╝');
  });
});
