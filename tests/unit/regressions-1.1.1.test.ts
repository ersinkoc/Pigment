/**
 * Regression tests for the 1.1.1 fixes. Each block failed against 1.1.0.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { createKernel } from '@oxog/plugin';
import chalk, {
  createPigment,
  pigment,
  red,
  bold,
  compose,
  resetColorSupportCache,
} from '../../src/index';
import { Chalk } from '../../src/core/chalk-default';
import {
  ansi256ToAnsi16,
  generateRgbCodeForLevel,
  generateAnsi256CodeForLevel,
  paintRgb,
} from '../../src/core/ansi';
import {
  gradientPlugin,
  themePlugin,
  semanticPlugin,
  boxPlugin,
  templatePlugin,
} from '../../src/plugins/index';
import { PluginError, StyleError, ColorError } from '../../src/errors';
import { getPluginApi } from '../../src/core/plugin-api';
import { createProxyPigment } from '../../src/core/proxy';
import type { PigmentInstance } from '../../src/types';
import type { PigmentContext, PigmentEvents } from '../../src/types';

const ESC = '\x1b[';

const savedEnv: Record<string, string | undefined> = {};

function withColorEnv(env: Record<string, string | undefined>): void {
  for (const [key, value] of Object.entries(env)) {
    if (!(key in savedEnv)) savedEnv[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  resetColorSupportCache();
}

afterEach(() => {
  for (const [key, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
    delete savedEnv[key];
  }
  resetColorSupportCache();
});

describe('color level is respected (1.1.1)', () => {
  it('level 0 and noColor return plain text from every API', () => {
    for (const p of [
      createPigment({ level: 0 }),
      createPigment({ noColor: true, forceColor: true }),
    ]) {
      expect(p.red('x')).toBe('x');
      expect(p.bold.red.bgBlue('x')).toBe('x');
      expect(p.rgb(255, 0, 0)('x')).toBe('x');
      expect(p.hex('#ff0000').bold('x')).toBe('x');
      expect(p.ansi256(196)('x')).toBe('x');
      expect(p.builder.bold().red().paint('x')).toBe('x');
      expect(p.red.visible('x')).toBe('');
    }
  });

  it('NO_COLOR=1 makes the default instance, the default export and standalone stylers plain', async () => {
    withColorEnv({ FORCE_COLOR: undefined, NO_COLOR: '1' });
    vi.resetModules();
    const fresh = await import('../../src/index');
    expect(fresh.pigment.red('x')).toBe('x');
    expect(fresh.default.red('x')).toBe('x');
    expect(fresh.default.bold.blue('x')).toBe('x');
    expect(fresh.red('x')).toBe('x');
    expect(fresh.compose(fresh.bold, fresh.red)('x')).toBe('x');
  });

  it('standalone stylers color when colors are supported', () => {
    withColorEnv({ FORCE_COLOR: '1', NO_COLOR: undefined });
    expect(red('x')).toBe(`${ESC}31mx${ESC}39m`);
    expect(compose(bold, red)('x')).toBe(`${ESC}31m${ESC}1mx${ESC}22m${ESC}39m`);
  });

  it('level 1 downsamples rgb/hex/hsl/ansi256 to the 16 basic colors', () => {
    const p = createPigment({ level: 1 });
    expect(p.rgb(255, 0, 0)('x')).toBe(`${ESC}91mx${ESC}39m`);
    expect(p.bgRgb(255, 0, 0)('x')).toBe(`${ESC}101mx${ESC}49m`);
    expect(p.hex('#800000')('x')).toBe(`${ESC}31mx${ESC}39m`);
    expect(p.hsl(120, 100, 50)('x')).toBe(`${ESC}92mx${ESC}39m`);
    expect(p.ansi256(196)('x')).toBe(`${ESC}91mx${ESC}39m`);
    expect(p.bgAnsi256(4)('x')).toBe(`${ESC}44mx${ESC}49m`);
    expect(p.builder.rgb(255, 0, 0).paint('x')).toBe(`${ESC}91mx${ESC}39m`);
    expect(p('x')).toBe('x');
  });

  it('level 2 downsamples rgb/hex/hsl to ANSI 256 and keeps ansi256', () => {
    const p = createPigment({ level: 2 });
    expect(p.hex('#ff8800')('x')).toBe(`${ESC}38;5;214mx${ESC}39m`);
    expect(p.bgRgb(128, 128, 128)('x')).toBe(`${ESC}48;5;244mx${ESC}49m`);
    expect(p.ansi256(196)('x')).toBe(`${ESC}38;5;196mx${ESC}39m`);
    expect(p.builder.bgHex('#ff8800').paint('x')).toBe(`${ESC}48;5;214mx${ESC}49m`);
  });

  it('level 3 keeps 24-bit color', () => {
    expect(createPigment({ level: 3 }).rgb(255, 0, 0)('x')).toBe(`${ESC}38;2;255;0;0mx${ESC}39m`);
  });

  it('ansi256ToAnsi16 matches chalk for the palette ranges', () => {
    expect(ansi256ToAnsi16(1)).toBe(31);
    expect(ansi256ToAnsi16(9)).toBe(91);
    expect(ansi256ToAnsi16(16)).toBe(30);
    expect(ansi256ToAnsi16(21)).toBe(94);
    expect(ansi256ToAnsi16(244)).toBe(37);
    expect(ansi256ToAnsi16(232)).toBe(30);
    expect(ansi256ToAnsi16(255)).toBe(37);
    expect(ansi256ToAnsi16(231)).toBe(97);
  });

  it('level helpers default to true color when the context has no level', () => {
    expect(generateRgbCodeForLevel(1, 2, 3, false, undefined).open).toBe(`${ESC}38;2;1;2;3m`);
    expect(generateAnsi256CodeForLevel(5, true, undefined).open).toBe(`${ESC}48;5;5m`);
    expect(paintRgb('', { r: 1, g: 2, b: 3 }, false, 3)).toBe('');
    expect(paintRgb('x', { r: 1, g: 2, b: 3 }, false, 0)).toBe('x');
  });
});

describe('chalk-style default export (1.1.1)', () => {
  it('chains like chalk', () => {
    const c = new Chalk({ level: 1 });
    expect(typeof chalk.bold.blue).toBe('function');
    expect(c.bold.blue('x')).toBe(`${ESC}1m${ESC}34mx${ESC}39m${ESC}22m`);
    expect(c.red.bold.underline('x')).toBe(createPigment({ level: 1 }).red.bold.underline('x'));
    expect(c.hex('#ff0000').bold('x')).toBe(`${ESC}91m${ESC}1mx${ESC}22m${ESC}39m`);
    expect(c.rgb(0, 0, 255).bgWhite('x')).toContain(`${ESC}47m`);
  });

  it('style properties work when destructured', () => {
    const { red: r, bold: b } = new Chalk({ level: 1 });
    expect(r('x')).toBe(`${ESC}31mx${ESC}39m`);
    expect(b.red('x')).toBe(`${ESC}1m${ESC}31mx${ESC}39m${ESC}22m`);
  });

  it('setting level changes the output, like chalk', () => {
    const c = new Chalk({ level: 3 });
    expect(c.rgb(255, 0, 0)('x')).toBe(`${ESC}38;2;255;0;0mx${ESC}39m`);
    c.level = 1;
    expect(c.level).toBe(1);
    expect(c.rgb(255, 0, 0)('x')).toBe(`${ESC}91mx${ESC}39m`);
    c.level = 0;
    expect(c.red.bold('x')).toBe('x');
    expect(c.visible('x')).toBe('');
  });
});

describe('builder (1.1.1)', () => {
  it('returns a fresh builder on every access', () => {
    const p = createPigment({ level: 1 });
    expect(p.builder).not.toBe(p.builder);
    expect(p.builder.bold().paint('a')).toBe(`${ESC}1ma${ESC}22m`);
    expect(p.builder.red().paint('b')).toBe(`${ESC}31mb${ESC}39m`);
    expect(pigment.builder).not.toBe(pigment.builder);
  });
});

describe('optional plugins are usable (1.1.1)', () => {
  const all = () => [
    gradientPlugin(),
    themePlugin({ preset: 'dracula' }),
    semanticPlugin(),
    boxPlugin(),
    templatePlugin(),
  ];

  it('createPigment({ plugins }) exposes their methods', () => {
    const p = createPigment({ level: 3, plugins: all() });
    expect(p.gradient('#ff0000', '#0000ff')('ab')).toBe(
      `${ESC}38;2;255;0;0ma${ESC}39m${ESC}38;2;0;0;255mb${ESC}39m`
    );
    expect(p.gradient('rgb(255, 0, 0)', [0, 0, 255])('a')).toBe(`${ESC}38;2;255;0;0ma${ESC}39m`);
    expect(p.gradient('#000', '#fff')('')).toBe('');
    expect(p.rainbow('ab').startsWith(`${ESC}38;2;255;0;0ma${ESC}39m${ESC}38;2;`)).toBe(true);
    expect(p.theme.keyword('const')).toBe(`${ESC}38;2;255;121;198mconst${ESC}39m`);
    expect(p.success('ok')).toBe(`${ESC}38;2;80;250;123mok${ESC}39m`);
    expect(p.error('no')).toContain('no');
    expect(p.warning('w')).toContain('w');
    expect(p.info('i')).toContain('i');
    expect(p.debug('d')).toContain('d');
    expect(p.box('Hi')).toBe('┌────┐\n│ Hi │\n└────┘');
    expect(p.box('Hi', { border: 'double', padding: 0, bgColor: '#000000' })).toBe(
      `${ESC}48;2;0;0;0m╔══╗\n║Hi║\n╚══╝${ESC}49m`
    );
    const name = 'db';
    expect(p.template`{red Error:} {bold ${name}} has {yellow.underline ${2}} issues`).toBe(
      `${ESC}31mError:${ESC}39m ${ESC}1mdb${ESC}22m has ${ESC}33m${ESC}4m2${ESC}24m${ESC}39m issues`
    );
  });

  it('pigment.use(plugin) adds them to an existing instance and returns it', () => {
    const p = createPigment({ level: 1 });
    expect(p.use(semanticPlugin({ success: '#00ff00' }))).toBe(p);
    expect(p.success('ok')).toBe(`${ESC}92mok${ESC}39m`);
  });

  it('runs onInit hooks of plugins added at creation or with use(), isolating failures', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const calls: string[] = [];
    const p = createPigment({
      level: 1,
      plugins: [{ name: 'a', version: '1.0.0', install() {}, onInit: () => void calls.push('a') }],
    });
    p.use({ name: 'b', version: '1.0.0', install() {}, onInit: () => void calls.push('b') });
    p.use({
      name: 'c',
      version: '1.0.0',
      install() {},
      onInit: () => Promise.reject(new Error('isolated')),
    });
    p.use({ name: 'd', version: '1.0.0', install() {} });
    await new Promise((resolve) => setImmediate(resolve));
    expect(calls).toEqual(['a', 'b']);
    expect(p.red('x')).toBe(`${ESC}31mx${ESC}39m`);
    // Reported, not dropped (the plugin has no onError)
    expect(consoleError).toHaveBeenCalledWith(
      '[@oxog/pigment] onInit of plugin "c" failed:',
      expect.objectContaining({ message: 'isolated' })
    );
    consoleError.mockRestore();
  });

  it("passes a failing onInit to the plugin's onError", async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const handled: Error[] = [];
    const p = createPigment({ level: 1 });
    p.use({
      name: 'e',
      version: '1.0.0',
      install() {},
      onInit: () => {
        throw new Error('init failed');
      },
      onError: (error) => void handled.push(error),
    });
    p.use({
      name: 'f',
      version: '1.0.0',
      install() {},
      onInit: () => {
        // eslint-disable-next-line @typescript-eslint/only-throw-error -- a non-Error value is wrapped
        throw 'not an error';
      },
      onError: () => {
        throw new Error('onError failed');
      },
    });
    await new Promise((resolve) => setImmediate(resolve));
    expect(handled).toEqual([new Error('init failed')]);
    expect(consoleError).toHaveBeenCalledTimes(1);
    expect(consoleError).toHaveBeenCalledWith(
      '[@oxog/pigment] onError of plugin "f" threw:',
      expect.objectContaining({ message: 'onError failed' })
    );
    consoleError.mockRestore();
  });

  it('respect the instance level', () => {
    const plain = createPigment({ level: 0, plugins: all() });
    expect(plain.gradient('#ff0000', '#0000ff')('ab')).toBe('ab');
    expect(plain.rainbow('ab')).toBe('ab');
    expect(plain.theme.error('e')).toBe('e');
    expect(plain.success('ok')).toBe('ok');
    expect(plain.box('x', { bgColor: '#ff0000' })).toBe('┌───┐\n│ x │\n└───┘');
    expect(plain.template`{red a} {bold.blue b}`).toBe('a b');
    expect(createPigment({ level: 2, plugins: all() }).success('ok')).toBe(
      `${ESC}38;5;120mok${ESC}39m`
    );
  });

  it('template blocks nest and values are never parsed as blocks', () => {
    const p = createPigment({ level: 1, plugins: [templatePlugin()] });
    const value = '{red not a block}';
    expect(p.template`{bold outer {red inner} done} ${value}`).toBe(
      `${ESC}1mouter ${ESC}31minner${ESC}39m done${ESC}22m {red not a block}`
    );
    expect(p.template`no blocks {here}`).toBe('no blocks {here}');
    expect(() => p.template`{nope x}`).toThrow(StyleError);
    expect(() => p.template`{bind x}`).toThrow(StyleError);
  });

  it('missing plugins fail with a PluginError naming the plugin', () => {
    const p = createPigment({ level: 1 });
    expect(() => p.gradient('#000', '#fff')).toThrow(PluginError);
    expect(() => p.success('x')).toThrow(/semanticPlugin/);
    expect(() => p.theme.keyword('x')).toThrow(/themePlugin/);
    expect(() => p.template`x`).toThrow(/templatePlugin/);
  });

  it('report invalid input', () => {
    const p = createPigment({
      level: 3,
      plugins: [gradientPlugin(), themePlugin({ custom: { keyword: '#ff0000' } }), boxPlugin()],
    });
    expect(() => p.gradient('rgb(nope)', '#fff')).toThrow(ColorError);
    expect(() => p.gradient('#fff', 'rgb(nope)')).toThrow(ColorError);
    expect(p.theme.keyword('k')).toBe(`${ESC}38;2;255;0;0mk${ESC}39m`);
    expect(() => p.theme.string('s')).toThrow(/Unknown theme color type: string/);
    expect(() => p.box('x', { border: 'wavy' as never })).toThrow(StyleError);
  });

  it('work on a plain kernel too (template falls back to a fresh proxy)', () => {
    const kernel = createKernel<PigmentContext, PigmentEvents>({
      context: {
        colorSupport: { level: 1, hasBasic: true, has256: false, has16m: false },
        level: 1,
        enabled: true,
      },
    });
    kernel.use(templatePlugin());
    kernel.use(boxPlugin());
    // The box event handler still returns the drawn box for direct listeners.
    expect(kernel.listPlugins().map((plugin) => plugin.name)).toEqual(['template', 'box']);
    const template = getPluginApi(kernel, 'template') as (
      s: TemplateStringsArray,
      ...v: unknown[]
    ) => string;
    expect(template`{red x}`).toBe(`${ESC}31mx${ESC}39m`);

    // use() on a proxy built directly from a kernel returns a proxy for it
    const proxy = createProxyPigment(kernel) as unknown as PigmentInstance;
    expect(proxy.use(gradientPlugin()).rainbow('a')).toBe(`${ESC}91ma${ESC}39m`);
  });
});
