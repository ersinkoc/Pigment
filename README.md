# @oxog/pigment

Terminal styling with a micro-kernel plugin architecture and a Chalk-style chainable API.

[![npm](https://img.shields.io/npm/v/@oxog/pigment)](https://www.npmjs.com/package/@oxog/pigment)
[![Build](https://img.shields.io/github/actions/workflow/publish.yml/ersinkoc/pigment)](https://github.com/ersinkoc/pigment)
[![Coverage](https://img.shields.io/codecov/c/github/ersinkoc/pigment?token=)](https://github.com/ersinkoc/pigment)
[![License](https://img.shields.io/npm/l/@oxog/pigment)](https://github.com/ersinkoc/pigment)
[![Bundle Size](https://img.shields.io/bundlephobia/minzip/@oxog/pigment)](https://bundlephobia.com/result?p=@oxog/pigment)

## Features

- **Zero runtime dependencies** - The `@oxog/plugin` kernel and `@oxog/types` are bundled into the build
- **Universal Runtime** - Works in Node.js and browsers with same API
- **Micro-Kernel Architecture** - Plugin system for extensibility
- **Chalk-style API** - Chainable default export (`chalk.red.bold('x')`) with a settable `level`; close to Chalk v5, not a full drop-in
- **Multiple API Styles** - Proxy chaining, function composition, builder pattern
- **Full Color Support** - 16 base colors, 256 colors, true color (RGB/HEX/HSL), downsampled to what the terminal supports
- **Environment Aware** - Respects NO_COLOR, FORCE_COLOR, TTY detection; plain text at color level 0
- **TypeScript** - Strict mode with full type safety

## Installation

```bash
npm install @oxog/pigment
```

## Quick Start

### Proxy-Based Chaining API (Primary)

```typescript
import { pigment } from '@oxog/pigment';

// Chain styles naturally
pigment.bold.red('Error!');
pigment.italic.blue.bgWhite('Info');
pigment.underline.yellow('Warning');

// Nested styles
pigment.red(`Error: ${pigment.bold('critical')} issue`);
```

### Function Composition API

```typescript
import { bold, red, compose } from '@oxog/pigment';

// Compose styles
const error = compose(bold, red);
console.log(error('Something went wrong'));

// Reusable styles
const highlight = compose(bold, red);
console.log(highlight('IMPORTANT'));
```

### Builder Pattern API

```typescript
import { createPigment } from '@oxog/pigment';

// `builder` returns a new builder on every access
const styled = createPigment().builder
  .bold()
  .red()
  .bgWhite()
  .paint('Styled text');

console.log(styled);
```

### Chalk-Style Default Export

```typescript
import chalk from '@oxog/pigment';

console.log(chalk.red.bold('Error'));
console.log(chalk.hex('#FF8800').underline('Orange'));
chalk.level = 0; // plain text from now on, like chalk
```

Close to Chalk v5 for everyday use, but not a full drop-in: there are no `Chalk`,
`chalkStderr` or `modifierNames` exports and no tagged templates.

## Colors

### 16 Base Colors

```typescript
pigment.black('text');
pigment.red('text');
pigment.green('text');
pigment.yellow('text');
pigment.blue('text');
pigment.magenta('text');
pigment.cyan('text');
pigment.white('text');
```

### Bright Variants

```typescript
pigment.blackBright('text');  // alias: gray
pigment.redBright('text');
pigment.greenBright('text');
pigment.yellowBright('text');
pigment.blueBright('text');
pigment.magentaBright('text');
pigment.cyanBright('text');
pigment.whiteBright('text');
```

### Background Colors

```typescript
pigment.bgRed('text');
pigment.bgGreen('text');
pigment.bgBlue('text');
pigment.bgYellow('text');
// ... all 16 colors
pigment.bgRedBright('text');
```

## Modifiers

```typescript
pigment.bold('Bold text');
pigment.dim('Dimmed text');
pigment.italic('Italic text');
pigment.underline('Underlined text');
pigment.strikethrough('Strikethrough text');
pigment.inverse('Inverse colors');
pigment.hidden('Hidden text');
pigment.reset('Reset all styles');
```

## Extended Colors

### ANSI 256

```typescript
pigment.ansi256(196)('Bright red');
pigment.bgAnsi256(21)('Blue background');
```

### True Color (RGB)

```typescript
pigment.rgb(255, 136, 0)('Orange text');
pigment.bgRgb(0, 120, 255)('Blue background');
```

### HEX Colors

```typescript
pigment.hex('#FF8800')('Orange text');
pigment.bgHex('#0078FF')('Blue background');
```

### HSL Colors

```typescript
pigment.hsl(30, 100, 50)('Orange text');
pigment.bgHsl(210, 100, 50)('Blue background');
```

## Environment Detection

```typescript
import { createPigment, supportsColor, resetColorSupportCache } from '@oxog/pigment';

// Check color support
console.log(supportsColor());
// { level: 3, hasBasic: true, has256: true, has16m: true }

// Override level
const p = createPigment({ level: 2 });
p.hex('#FF8800')('Orange'); // downsampled to ANSI 256: \x1b[38;5;214m

// Reset cached detection (useful for testing)
resetColorSupportCache();
```

### Environment Variables

- `FORCE_COLOR` - Forces the color level (`''`/`true` = 1, `false` = 0, or `0`-`3`); wins over `NO_COLOR`
- `NO_COLOR` - Disables colors (non-empty value)
- `TERM` / `COLORTERM` - `dumb` disables colors; `*256color` = level 2; `truecolor`/`24bit` = level 3

Without a TTY (piped output) colors are off unless `CI` is set.

### Color Levels

Output follows the level of the instance, like chalk:

| Level | Output |
|-------|--------|
| 0 | Plain text, no ANSI codes |
| 1 | 16 colors; rgb/hex/hsl/ansi256 become the closest basic color |
| 2 | 256 colors; rgb/hex/hsl become the closest ANSI 256 color |
| 3 | 24-bit true color |

Standalone stylers (`red`, `compose(...)`) use the detected level.

### Lean Core Entry

`@oxog/pigment/core` exports only the standalone stylers (`red`, `bold`, ...,
`compose`), color-support detection and the color converters, without the
plugin kernel behind `createPigment()` (~2.5 KB gzipped instead of ~15 KB). Use
it in libraries that only need basic colors:

```typescript
import { red, bold, compose, detectColorSupport } from '@oxog/pigment/core';

console.log(compose(bold, red)('Error!'));
console.log(red(`Error: ${bold('critical')} issue`)); // nests like pigment.red
```

The detected color support is cached once per process and shared by all entry
points, so `resetColorSupportCache()` from `@oxog/pigment` or `@oxog/pigment/core`
resets it for both.

## Plugin System

### Core Plugins (Always Loaded)

```typescript
// 16 ANSI colors
baseColorsPlugin

// Text modifiers
modifiersPlugin

// 256-color palette
ansi256Plugin

// RGB/HEX/HSL color support
trueColorPlugin

// Nested/composed styles
nestingPlugin

// Environment detection
environmentPlugin
```

### Optional Plugins (Opt-in)

Optional plugins add methods to an instance. Pass them to `createPigment({ plugins })` or
add them later with `pigment.use(plugin)` (returns the instance). Their output follows the
instance's color level. Calling a method whose plugin is not installed throws a
`PluginError` (exported from `@oxog/pigment`) naming the plugin.

Errors thrown by your plugins: an `install()` that throws throws from `createPigment()` / `use()`.
An `onInit` hook runs on the next microtask; if it throws or rejects, the error goes to the
plugin's `onError`, or to `console.error` (prefix `[@oxog/pigment]`) when it has none, and the
instance keeps working.

#### Gradient Plugin

```typescript
import { createPigment } from '@oxog/pigment';
import { gradientPlugin } from '@oxog/pigment/plugins';

const pigment = createPigment({ plugins: [gradientPlugin({ steps: 10 })] });

// Linear gradient: '#hex', 'rgb(r, g, b)' or [r, g, b]
pigment.gradient('#FF0000', '#0000FF')('Hex gradient');
pigment.gradient([255, 0, 0], 'rgb(0, 0, 255)')('RGB gradient');

// Rainbow
pigment.rainbow('Rainbow text');
```

#### Theme Plugin

```typescript
import { createPigment } from '@oxog/pigment';
import { themePlugin } from '@oxog/pigment/plugins';

const pigment = createPigment({ plugins: [themePlugin({ preset: 'monokai' })] });

pigment.theme.keyword('const');
pigment.theme.string('"hello"');
pigment.theme.number('42');
pigment.theme.comment('// note');
pigment.theme.error('Error!');
pigment.theme.success('Done!');
pigment.theme.warning('Careful');
pigment.theme.info('Note');
```

**Available Presets**: monokai, dracula, nord, github, vscode, tokyo-night, catppuccin, one-dark, solarized

#### Semantic Plugin

```typescript
import { createPigment } from '@oxog/pigment';
import { semanticPlugin } from '@oxog/pigment/plugins';

const pigment = createPigment({ plugins: [semanticPlugin()] });

pigment.success('✓ Task completed');
pigment.error('✗ Task failed');
pigment.warning('⚠ Check this');
pigment.info('ℹ Note');
pigment.debug('[DEBUG] value');

// Custom colors (hex)
semanticPlugin({ success: '#00FF00', error: '#FF0000', warning: '#FFAA00', info: '#00AAFF', debug: '#888888' });
```

#### Box Plugin

```typescript
import { createPigment } from '@oxog/pigment';
import { boxPlugin } from '@oxog/pigment/plugins';

const pigment = createPigment({ plugins: [boxPlugin()] });

pigment.box('Hello World');
// ┌─────────────┐
// │ Hello World │
// └─────────────┘

pigment.box('Error!', { border: 'double', padding: 0, bgColor: '#300000' });
// ╔══════╗
// ║Error!║
// ╚══════╝
```

**Border Styles**: single, double, rounded, bold, classic

#### Template Plugin

```typescript
import { createPigment } from '@oxog/pigment';
import { templatePlugin } from '@oxog/pigment/plugins';

const pigment = createPigment({ plugins: [templatePlugin()] });
const name = 'api';
const count = 3;

// {style text} blocks, style chains with dots; blocks nest
console.log(pigment.template`{red Error:} {bold ${name}} has {yellow ${count}} issues`);
console.log(pigment.template`{bold.red CRITICAL:} {dim system {underline failure}}`);
```

Interpolated values are inserted as-is and never parsed as blocks.

### Ecosystem Plugin

```typescript
import { createKernel } from '@oxog/pigment';
import { pigmentPlugin } from '@oxog/pigment/plugins';

// On any @oxog/plugin kernel: adds kernel.pigment (a pigment instance)
const kernel = createKernel();
kernel.use(pigmentPlugin({ theme: 'monokai', level: 3 }));
```

## API Reference

### createPigment

```typescript
import { createPigment } from '@oxog/pigment';
import { boxPlugin } from '@oxog/pigment/plugins';

const pigment = createPigment({
  level: 3,              // Color level 0-3 (default: detected)
  forceColor: false,     // Use options.level, or 3, even without color support
  noColor: false,        // Level 0: plain text
  plugins: []            // Plugins to install
});

pigment.level;           // 0-3
pigment.builder;         // new BuilderPigment on every access
pigment.use(boxPlugin()); // install a plugin, returns the instance
```

### Type Definitions

```typescript
interface Pigment {
  // Text modifiers
  bold: Pigment;
  dim: Pigment;
  italic: Pigment;
  // ... all modifiers

  // Foreground colors
  black: Pigment;
  red: Pigment;
  green: Pigment;
  // ... all colors

  // Background colors
  bgBlack: Pigment;
  bgRed: Pigment;
  // ... all background colors

  // Extended colors
  ansi256(code: number): Pigment;
  rgb(r: number, g: number, b: number): Pigment;
  hex(color: string): Pigment;
  hsl(h: number, s: number, l: number): Pigment;

  // Function call
  (text: string): string;
}
```

## Platform Support

| Platform | Output | Auto-Detection |
|----------|---------|---------------|
| Node.js | ANSI escape codes | ✅ TTY, TERM, CI |
| Browser | ANSI escape codes (level 1 by default) | Fixed level 1 |

## Technical Specifications

| Requirement | Value |
|-------------|-------|
| Runtime | Universal (Node.js + Browser) |
| Module Format | ESM + CJS |
| Node.js | >= 18 |
| TypeScript | >= 5.0 |
| `dist/index.js` | ~70 KB, ~15 KB gzipped (bundles `@oxog/plugin` and `@oxog/types`) |
| `dist/plugins/index.js` | ~62 KB, ~14 KB gzipped |
| `dist/core.js` | ~9.5 KB, ~2.5 KB gzipped (no plugin kernel) |
| Test Coverage | 100% (enforced) |

## Dependencies

None at runtime. The `@oxog/plugin` micro-kernel and the `@oxog/types` code and
types Pigment uses are bundled into `dist` (JavaScript and type declarations),
so installing `@oxog/pigment` installs nothing else.

## License

MIT © Ersin Koç

## Links

- [GitHub](https://github.com/ersinkoc/pigment)
- [Website](https://pigment.oxog.dev)
- [npm](https://www.npmjs.com/package/@oxog/pigment)

Made with ❤️ by Ersin KOÇ
