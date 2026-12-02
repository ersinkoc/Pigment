/**
 * README examples, verbatim. Every ```typescript block of README.md is either
 * reproduced below (between `README` markers, imports omitted because they are
 * hoisted to the top of this file and checked separately) and run, or is an
 * API listing whose names are checked. The drift guard at the bottom fails
 * when the README changes without this file.
 *
 * vitest.config.ts sets FORCE_COLOR=3, so the detected level is 3 (truecolor)
 * unless a test changes the environment. Assertions compare the text with ANSI
 * codes stripped and check separately whether escape codes are present.
 */
/* eslint-disable no-control-regex, @typescript-eslint/no-unused-expressions --
   assertions match ANSI escape codes; the README's createPigment block reads
   `pigment.level` and `pigment.builder` as bare statements */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import chalk, {
  pigment,
  bold,
  red,
  compose,
  createPigment,
  createKernel,
  supportsColor,
  resetColorSupportCache,
  PluginError,
} from '../../src/index';
import * as rootEntry from '../../src/index';
import * as pluginsEntry from '../../src/plugins/index';
import * as coreEntry from '../../src/core-entry';
import {
  gradientPlugin,
  themePlugin,
  semanticPlugin,
  boxPlugin,
  templatePlugin,
  pigmentPlugin,
} from '../../src/plugins/index';

// vitest runs from the package root
const readmePath = resolve(process.cwd(), 'README.md');
const thisFile = resolve(process.cwd(), 'tests/readme/readme-examples.test.ts');

const ANSI = /\x1b\[[0-9;]*m/g;
const strip = (s: string) => s.replace(ANSI, '');
const hasAnsi = (s: string) => /\x1b\[/.test(s);

function captureLogs(): unknown[] {
  const logs: unknown[] = [];
  vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
    logs.push(args.length === 1 ? args[0] : args);
  });
  return logs;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  resetColorSupportCache();
});

describe('README examples', () => {
  it('Quick Start: Proxy-Based Chaining API', () => {
    // README:begin
    // Chain styles naturally
    pigment.bold.red('Error!');
    pigment.italic.blue.bgWhite('Info');
    pigment.underline.yellow('Warning');

    // Nested styles
    pigment.red(`Error: ${pigment.bold('critical')} issue`);
    // README:end
    expect(pigment.bold.red('Error!')).toBe('\x1b[1m\x1b[31mError!\x1b[39m\x1b[22m');
    expect(strip(pigment.italic.blue.bgWhite('Info'))).toBe('Info');
    expect(hasAnsi(pigment.underline.yellow('Warning'))).toBe(true);
    const nested = pigment.red(`Error: ${pigment.bold('critical')} issue`);
    expect(strip(nested)).toBe('Error: critical issue');
    // " issue" stays red: bold closes with 22m, not a full reset
    expect(nested).toBe('\x1b[31mError: \x1b[1mcritical\x1b[22m issue\x1b[39m');
  });

  it('Quick Start: Function Composition API', () => {
    const logs = captureLogs();
    // README:begin
    // Compose styles
    const error = compose(bold, red);
    console.log(error('Something went wrong'));

    // Reusable styles
    const highlight = compose(bold, red);
    console.log(highlight('IMPORTANT'));
    // README:end
    expect((logs as string[]).map(strip)).toEqual(['Something went wrong', 'IMPORTANT']);
    expect(logs[0]).toBe('\x1b[31m\x1b[1mSomething went wrong\x1b[22m\x1b[39m');
  });

  it('Quick Start: Builder Pattern API', () => {
    const logs = captureLogs();
    // README:begin
    // `builder` returns a new builder on every access
    const styled = createPigment().builder
      .bold()
      .red()
      .bgWhite()
      .paint('Styled text');

    console.log(styled);
    // README:end
    expect(strip(styled)).toBe('Styled text');
    expect(styled).toBe('\x1b[1m\x1b[31m\x1b[47mStyled text\x1b[49m\x1b[39m\x1b[22m');
    expect(logs).toEqual([styled]);
    const p = createPigment();
    expect(p.builder).not.toBe(p.builder);
  });

  it('Quick Start: Chalk-Style Default Export', () => {
    const logs = captureLogs();
    const level = chalk.level;
    try {
      // README:begin
      console.log(chalk.red.bold('Error'));
      console.log(chalk.hex('#FF8800').underline('Orange'));
      chalk.level = 0; // plain text from now on, like chalk
      // README:end
      expect((logs as string[]).map(strip)).toEqual(['Error', 'Orange']);
      expect(logs[1]).toBe('\x1b[38;2;255;136;0m\x1b[4mOrange\x1b[24m\x1b[39m');
      expect(chalk.red.bold('Error')).toBe('Error');
      expect(chalk.hex('#FF8800')('Orange')).toBe('Orange');
    } finally {
      chalk.level = level;
    }
    expect(hasAnsi(chalk.red('x'))).toBe(true);
  });

  it('Colors: 16 Base Colors', () => {
    // README:begin
    pigment.black('text');
    pigment.red('text');
    pigment.green('text');
    pigment.yellow('text');
    pigment.blue('text');
    pigment.magenta('text');
    pigment.cyan('text');
    pigment.white('text');
    // README:end
    const codes = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'].map(
      (name, i) => {
        const s = (pigment as unknown as Record<string, (t: string) => string>)[name]!('text');
        expect(strip(s)).toBe('text');
        return s.startsWith(`\x1b[${30 + i}m`);
      }
    );
    expect(codes.every(Boolean)).toBe(true);
  });

  it('Colors: Bright Variants', () => {
    // README:begin
    pigment.blackBright('text');  // alias: gray
    pigment.redBright('text');
    pigment.greenBright('text');
    pigment.yellowBright('text');
    pigment.blueBright('text');
    pigment.magentaBright('text');
    pigment.cyanBright('text');
    pigment.whiteBright('text');
    // README:end
    expect(pigment.gray('text')).toBe(pigment.blackBright('text'));
    expect(pigment.blackBright('text')).toBe('\x1b[90mtext\x1b[39m');
    expect(pigment.whiteBright('text')).toBe('\x1b[97mtext\x1b[39m');
  });

  it('Colors: Background Colors', () => {
    // README:begin
    pigment.bgRed('text');
    pigment.bgGreen('text');
    pigment.bgBlue('text');
    pigment.bgYellow('text');
    // ... all 16 colors
    pigment.bgRedBright('text');
    // README:end
    expect(pigment.bgRed('text')).toBe('\x1b[41mtext\x1b[49m');
    expect(pigment.bgRedBright('text')).toBe('\x1b[101mtext\x1b[49m');
    const bg = Object.keys(rootEntry).filter((name) => /^bg[A-Z]/.test(name));
    // 16 colors plus the bgGray / bgGrey aliases
    expect(bg).toHaveLength(18);
    for (const name of bg) {
      expect(strip((pigment as unknown as Record<string, (t: string) => string>)[name]!('t'))).toBe(
        't'
      );
    }
  });

  it('Modifiers', () => {
    // README:begin
    pigment.bold('Bold text');
    pigment.dim('Dimmed text');
    pigment.italic('Italic text');
    pigment.underline('Underlined text');
    pigment.strikethrough('Strikethrough text');
    pigment.inverse('Inverse colors');
    pigment.hidden('Hidden text');
    pigment.reset('Reset all styles');
    // README:end
    expect(pigment.bold('Bold text')).toBe('\x1b[1mBold text\x1b[22m');
    expect(pigment.strikethrough('x')).toBe('\x1b[9mx\x1b[29m');
    expect(strip(pigment.hidden('Hidden text'))).toBe('Hidden text');
    expect(pigment.reset('x')).toBe('\x1b[0mx\x1b[0m');
  });

  it('Extended Colors: ANSI 256', () => {
    // README:begin
    pigment.ansi256(196)('Bright red');
    pigment.bgAnsi256(21)('Blue background');
    // README:end
    expect(pigment.ansi256(196)('Bright red')).toBe('\x1b[38;5;196mBright red\x1b[39m');
    expect(pigment.bgAnsi256(21)('Blue background')).toBe('\x1b[48;5;21mBlue background\x1b[49m');
  });

  it('Extended Colors: True Color (RGB)', () => {
    // README:begin
    pigment.rgb(255, 136, 0)('Orange text');
    pigment.bgRgb(0, 120, 255)('Blue background');
    // README:end
    expect(pigment.rgb(255, 136, 0)('Orange text')).toBe('\x1b[38;2;255;136;0mOrange text\x1b[39m');
    expect(pigment.bgRgb(0, 120, 255)('x')).toBe('\x1b[48;2;0;120;255mx\x1b[49m');
  });

  it('Extended Colors: HEX Colors', () => {
    // README:begin
    pigment.hex('#FF8800')('Orange text');
    pigment.bgHex('#0078FF')('Blue background');
    // README:end
    expect(pigment.hex('#FF8800')('Orange text')).toBe(pigment.rgb(255, 136, 0)('Orange text'));
    expect(pigment.bgHex('#0078FF')('x')).toBe(pigment.bgRgb(0, 120, 255)('x'));
  });

  it('Extended Colors: HSL Colors', () => {
    // README:begin
    pigment.hsl(30, 100, 50)('Orange text');
    pigment.bgHsl(210, 100, 50)('Blue background');
    // README:end
    expect(pigment.hsl(30, 100, 50)('Orange text')).toBe('\x1b[38;2;255;128;0mOrange text\x1b[39m');
    expect(pigment.bgHsl(210, 100, 50)('x')).toBe('\x1b[48;2;0;128;255mx\x1b[49m'); // CSS: rgb(0 128 255)
  });

  it('Environment Detection', () => {
    const logs = captureLogs();
    // README:begin
    // Check color support
    console.log(supportsColor());
    // { level: 3, hasBasic: true, has256: true, has16m: true }

    // Override level
    const p = createPigment({ level: 2 });
    p.hex('#FF8800')('Orange'); // downsampled to ANSI 256: \x1b[38;5;214m

    // Reset cached detection (useful for testing)
    resetColorSupportCache();
    // README:end
    expect(logs).toEqual([{ level: 3, hasBasic: true, has256: true, has16m: true }]);
    expect(p.hex('#FF8800')('Orange')).toBe('\x1b[38;5;214mOrange\x1b[39m');
  });

  it('Lean Core Entry', () => {
    const { red, bold, compose } = coreEntry;
    const logs = captureLogs();
    // README:begin
    console.log(compose(bold, red)('Error!'));
    console.log(red(`Error: ${bold('critical')} issue`)); // nests like pigment.red
    // README:end
    expect((logs as string[]).map(strip)).toEqual(['Error!', 'Error: critical issue']);
    expect(logs[1]).toBe(pigment.red(`Error: ${pigment.bold('critical')} issue`));
    expect(typeof coreEntry.detectColorSupport).toBe('function');
    expect('createPigment' in coreEntry).toBe(false);
  });

  it('Gradient Plugin', () => {
    // README:begin
    const pigment = createPigment({ plugins: [gradientPlugin({ steps: 10 })] });

    // Linear gradient: '#hex', 'rgb(r, g, b)' or [r, g, b]
    pigment.gradient('#FF0000', '#0000FF')('Hex gradient');
    pigment.gradient([255, 0, 0], 'rgb(0, 0, 255)')('RGB gradient');

    // Rainbow
    pigment.rainbow('Rainbow text');
    // README:end
    const hex = pigment.gradient('#FF0000', '#0000FF')('Hex gradient');
    const rgb = pigment.gradient([255, 0, 0], 'rgb(0, 0, 255)')('Hex gradient');
    expect(strip(hex)).toBe('Hex gradient');
    // the three color notations give the same gradient
    expect(rgb).toBe(hex);
    expect(hex.startsWith('\x1b[38;2;255;0;0mH')).toBe(true);
    const rainbow = pigment.rainbow('Rainbow text');
    expect(strip(rainbow)).toBe('Rainbow text');
    expect(new Set(rainbow.match(/\x1b\[38;2;[0-9;]+m/g)).size).toBeGreaterThan(1);
  });

  it('Theme Plugin', () => {
    // README:begin
    const pigment = createPigment({ plugins: [themePlugin({ preset: 'monokai' })] });

    pigment.theme.keyword('const');
    pigment.theme.string('"hello"');
    pigment.theme.number('42');
    pigment.theme.comment('// note');
    pigment.theme.error('Error!');
    pigment.theme.success('Done!');
    pigment.theme.warning('Careful');
    pigment.theme.info('Note');
    // README:end
    expect(strip(pigment.theme.keyword('const'))).toBe('const');
    expect(hasAnsi(pigment.theme.keyword('const'))).toBe(true);
    expect(strip(pigment.theme.info('Note'))).toBe('Note');
    for (const preset of [
      'monokai',
      'dracula',
      'nord',
      'github',
      'vscode',
      'tokyo-night',
      'catppuccin',
      'one-dark',
      'solarized',
    ] as const) {
      const p = createPigment({ plugins: [themePlugin({ preset })] });
      expect(strip(p.theme.error('x')), preset).toBe('x');
    }
  });

  it('Semantic Plugin', () => {
    // README:begin
    const pigment = createPigment({ plugins: [semanticPlugin()] });

    pigment.success('✓ Task completed');
    pigment.error('✗ Task failed');
    pigment.warning('⚠ Check this');
    pigment.info('ℹ Note');
    pigment.debug('[DEBUG] value');

    // Custom colors (hex)
    semanticPlugin({ success: '#00FF00', error: '#FF0000', warning: '#FFAA00', info: '#00AAFF', debug: '#888888' });
    // README:end
    expect(strip(pigment.success('✓ Task completed'))).toBe('✓ Task completed');
    expect(hasAnsi(pigment.debug('[DEBUG] value'))).toBe(true);
    const custom = createPigment({
      plugins: [semanticPlugin({ success: '#00FF00', error: '#FF0000' })],
    });
    expect(custom.success('ok')).toBe('\x1b[38;2;0;255;0mok\x1b[39m');
    expect(custom.error('no')).toBe('\x1b[38;2;255;0;0mno\x1b[39m');
  });

  it('Box Plugin', () => {
    // README:begin
    const pigment = createPigment({ plugins: [boxPlugin()] });

    pigment.box('Hello World');
    // ┌─────────────┐
    // │ Hello World │
    // └─────────────┘

    pigment.box('Error!', { border: 'double', padding: 0, bgColor: '#300000' });
    // ╔══════╗
    // ║Error!║
    // ╚══════╝
    // README:end
    expect(pigment.box('Hello World')).toBe(
      ['┌─────────────┐', '│ Hello World │', '└─────────────┘'].join('\n')
    );
    const error = pigment.box('Error!', { border: 'double', padding: 0, bgColor: '#300000' });
    expect(strip(error)).toBe(['╔══════╗', '║Error!║', '╚══════╝'].join('\n'));
    expect(error.startsWith('\x1b[48;2;48;0;0m')).toBe(true);
    for (const border of ['single', 'double', 'rounded', 'bold', 'classic'] as const) {
      expect(strip(pigment.box('x', { border, padding: 0 })).split('\n'), border).toHaveLength(3);
    }
  });

  it('Template Plugin', () => {
    const logs = captureLogs();
    // README:begin
    const pigment = createPigment({ plugins: [templatePlugin()] });
    const name = 'api';
    const count = 3;

    // {style text} blocks, style chains with dots; blocks nest
    console.log(pigment.template`{red Error:} {bold ${name}} has {yellow ${count}} issues`);
    console.log(pigment.template`{bold.red CRITICAL:} {dim system {underline failure}}`);
    // README:end
    expect((logs as string[]).map(strip)).toEqual([
      'Error: api has 3 issues',
      'CRITICAL: system failure',
    ]);
    expect(logs[0]).toBe(
      '\x1b[31mError:\x1b[39m \x1b[1mapi\x1b[22m has \x1b[33m3\x1b[39m issues'
    );
    // Interpolated values are inserted as-is and never parsed as blocks
    const value = '{red not a block}';
    expect(pigment.template`{bold ${value}}`).toBe('\x1b[1m{red not a block}\x1b[22m');
  });

  it('Ecosystem Plugin', () => {
    // README:begin
    // On any @oxog/plugin kernel: adds kernel.pigment (a pigment instance)
    const kernel = createKernel();
    kernel.use(pigmentPlugin({ theme: 'monokai', level: 3 }));
    // README:end
    const added = (kernel as unknown as { pigment: typeof pigment }).pigment;
    expect(added.level).toBe(3);
    expect(added.red('x')).toBe('\x1b[31mx\x1b[39m');
  });

  it('API Reference: createPigment', () => {
    // README:begin
    const pigment = createPigment({
      level: 3,              // Color level 0-3 (default: detected)
      forceColor: false,     // Use options.level, or 3, even without color support
      noColor: false,        // Level 0: plain text
      plugins: []            // Plugins to install
    });

    pigment.level;           // 0-3
    pigment.builder;         // new BuilderPigment on every access
    pigment.use(boxPlugin()); // install a plugin, returns the instance
    // README:end
    expect(pigment.level).toBe(3);
    expect(pigment.builder).not.toBe(pigment.builder);
    expect(pigment.use(semanticPlugin())).toBe(pigment);
    expect(strip(pigment.box('x', { padding: 0 }))).toBe('┌─┐\n│x│\n└─┘');
    expect(createPigment({ level: 3, noColor: true }).red('x')).toBe('x');
  });
});

describe('README prose claims', () => {
  it('Color Levels table: output follows the level of the instance', () => {
    const at = (level: 0 | 1 | 2 | 3) => createPigment({ level, forceColor: true });
    expect(at(0).hex('#FF8800').bold('x')).toBe('x');
    expect(hasAnsi(at(0).red('x'))).toBe(false);
    expect(at(1).rgb(255, 0, 0)('x')).toMatch(/^\x1b\[(3[0-7]|9[0-7])mx/);
    expect(at(2).rgb(255, 136, 0)('x')).toBe('\x1b[38;5;214mx\x1b[39m');
    expect(at(3).rgb(255, 136, 0)('x')).toBe('\x1b[38;2;255;136;0mx\x1b[39m');
  });

  it('NO_COLOR disables colors; FORCE_COLOR wins over NO_COLOR', () => {
    vi.stubEnv('FORCE_COLOR', undefined);
    vi.stubEnv('NO_COLOR', '1');
    resetColorSupportCache();
    expect(supportsColor().level).toBe(0);
    expect(red('x')).toBe('x');
    expect(createPigment().red('x')).toBe('x');

    vi.stubEnv('FORCE_COLOR', '3');
    resetColorSupportCache();
    expect(supportsColor().level).toBe(3);
    expect(strip(red('x'))).toBe('x');
    expect(hasAnsi(red('x'))).toBe(true);

    vi.stubEnv('FORCE_COLOR', '0');
    vi.stubEnv('NO_COLOR', undefined);
    resetColorSupportCache();
    expect(red('x')).toBe('x');
  });

  it('FORCE_COLOR values and TERM', () => {
    const levelWith = (env: Record<string, string | undefined>) => {
      vi.unstubAllEnvs();
      for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
      resetColorSupportCache();
      return supportsColor().level;
    };
    expect(levelWith({ FORCE_COLOR: '' })).toBe(1);
    expect(levelWith({ FORCE_COLOR: 'true' })).toBe(1);
    expect(levelWith({ FORCE_COLOR: 'false' })).toBe(0);
    expect(levelWith({ FORCE_COLOR: '2' })).toBe(2);
    const tty = { FORCE_COLOR: undefined, NO_COLOR: undefined, CI: 'true', COLORTERM: undefined };
    expect(levelWith({ ...tty, TERM: 'dumb' })).toBe(0);
    expect(levelWith({ ...tty, TERM: 'xterm-256color' })).toBe(2);
    expect(levelWith({ ...tty, TERM: 'xterm', COLORTERM: 'truecolor' })).toBe(3);
  });

  it('the color-support cache is shared by the root and /core entries', () => {
    vi.stubEnv('FORCE_COLOR', '1');
    resetColorSupportCache();
    expect(coreEntry.detectColorSupport().level).toBe(1);
    vi.stubEnv('FORCE_COLOR', '2');
    coreEntry.resetColorSupportCache();
    expect(supportsColor().level).toBe(2);
  });

  it('a method whose plugin is not installed throws a PluginError naming it', () => {
    const p = createPigment();
    expect(() => p.box('x')).toThrow(PluginError);
    expect(() => p.box('x')).toThrow(/box/);
  });
});

describe('README API listings', () => {
  const readme = readFileSync(readmePath, 'utf8');
  const blocks = [...readme.matchAll(/```typescript\n([\s\S]*?)```/g)].map((m) => m[1] as string);

  it('lists the core plugins that exist', () => {
    const listing = blocks.find((b) => b.includes('baseColorsPlugin'));
    const names = (listing ?? '')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('//'));
    expect(names).toHaveLength(6);
    for (const name of names) {
      expect(typeof (pluginsEntry as Record<string, unknown>)[name], name).toBe('function');
      expect(typeof (rootEntry.plugins as Record<string, unknown>)[name], name).toBe('function');
    }
  });

  it('every member of the Pigment interface listing exists on an instance', () => {
    const listing = blocks.find((b) => b.startsWith('interface Pigment {')) ?? '';
    const members = [...listing.matchAll(/^ {2}(\w+)[:(]/gm)].map((m) => m[1] as string);
    expect(members.length).toBeGreaterThan(10);
    for (const name of members) {
      expect(name in pigment, name).toBe(true);
      expect((pigment as unknown as Record<string, unknown>)[name], name).toBeDefined();
    }
    expect(typeof pigment).toBe('function');
  });

  it('every name a README block imports is exported by that entry point', () => {
    const entries: Record<string, Record<string, unknown>> = {
      '@oxog/pigment': rootEntry,
      '@oxog/pigment/plugins': pluginsEntry,
      '@oxog/pigment/core': coreEntry,
    };
    let imports = 0;
    for (const m of readme.matchAll(/^import (.+) from '([^']+)';$/gm)) {
      const [, clause, from] = m as unknown as [string, string, string];
      const entry = entries[from];
      expect(entry, from).toBeDefined();
      const named = /\{([^}]*)\}/.exec(clause)?.[1] ?? '';
      const defaultName = clause.replace(/\{[^}]*\}/, '').replace(',', '').trim();
      if (defaultName) expect(entry!.default, `${from} default`).toBeDefined();
      for (const name of named.split(',').map((n) => n.trim()).filter(Boolean)) {
        expect(entry![name], `${name} from ${from}`).toBeDefined();
        imports++;
      }
    }
    expect(imports).toBeGreaterThan(15);
  });
});

describe('README drift guard', () => {
  // Blocks that are not reproduced verbatim, with the reason.
  const allowlist: Record<string, string> = {
    'baseColorsPlugin': 'Core Plugins listing (names only), checked in "README API listings"',
    'interface Pigment {': 'Type Definitions excerpt with `// ...`, checked in "README API listings"',
  };

  it('every runnable README example is reproduced verbatim in this file', () => {
    const readme = readFileSync(readmePath, 'utf8');
    const source = readFileSync(thisFile, 'utf8');
    const normalize = (text: string) => text.replace(/\s+/g, ' ').trim();
    const reproduced = [...source.matchAll(/\/\/ README:begin\n([\s\S]*?)\/\/ README:end/g)].map(
      (m) => normalize(m[1] as string)
    );
    const blocks = [...readme.matchAll(/```typescript\n([\s\S]*?)```/g)].map((m) => m[1] as string);
    let checked = 0;
    let allowed = 0;
    for (const block of blocks) {
      if (Object.keys(allowlist).some((marker) => block.includes(marker))) {
        allowed++;
        continue;
      }
      const code = normalize(
        block
          .split('\n')
          .filter((line) => !line.startsWith('import '))
          .join('\n')
      );
      expect(reproduced, code.slice(0, 60)).toContain(code);
      checked++;
    }
    expect(allowed).toBe(Object.keys(allowlist).length);
    expect(checked).toBe(21);
    expect(reproduced).toHaveLength(21);
  });
});
