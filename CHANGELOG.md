# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed
- A plugin `onInit` hook that threw or rejected (it runs on the next microtask after `createPigment({ plugins })` / `use()`) was silently ignored, even when the plugin had an `onError` hook. The error now goes to the plugin's `onError`, or to `console.error` (prefix `[@oxog/pigment]`) when it has none; the instance keeps working.

## [1.3.5] - 2026-12-04

### Fixed
- Theme presets and box borders are looked up by their own names only. `themePlugin({ preset: 'constructor' })` (or `'toString'`, `'__proto__'`) was accepted and every `pigment.theme.*` call then threw `Unknown theme color type`; it now throws `Unknown theme preset` when the plugin is created. `pigmentPlugin({ theme })` with such a name falls back to monokai as it does for other unknown names, and `pigment.box(text, { border: 'constructor' })` throws `StyleError: Unknown box border` instead of a `TypeError`.

## [1.3.4] - 2026-12-04

### Fixed
- `ansi256()`/`bgAnsi256()` round a fractional palette index, as `rgb()` already rounds its channels. Before, `pigment.ansi256(1.5)` wrote `\x1b[38;5;1.5m`, and at the 16-color level `\x1b[31.5m`; terminals parse neither.

## [1.3.3] - 2026-12-03

### Fixed
- `rgb()`/`bgRgb()` (and `hsl()`) and `ansi256()`/`bgAnsi256()` now throw a `StyleError` for `NaN`, as they already did for out-of-range values; before, they wrote a malformed escape such as `\x1b[38;2;NaN;0;0m`. Fractional RGB channels (`pigment.rgb(255 * 0.3, 0, 0)`) are rounded at level 3 instead of being written as `38;2;76.5;0;0`, which terminals do not parse.

## [1.3.2] - 2026-12-02

### Added
- `PluginError` (thrown when a plugin method is used without its plugin) and its base class `PigmentError` are exported from `@oxog/pigment`, so callers can test for them with `instanceof`. Each error class is now one class per process, shared by the root, `/plugins` and `/core` entries and by the ESM and CommonJS builds, so an error thrown by an instance from `/plugins` (such as `kernel.pigment` from `pigmentPlugin()`) is `instanceof` the root export too. `/core` still bundles only the classes it uses.
- `'name' in pigment` is `true` for everything an instance provides (`level`, `supportsColor`, modifiers, colors, `ansi256`/`rgb`/`hex`/`hsl` and their `bg` forms, `visible`, `use`), and for a plugin method once its plugin is installed. It was `false` although the methods worked.

### Fixed
- The `monokai` theme preset was a copy of `dracula`. It now uses the Monokai palette: keywords and errors `#f92672`, strings `#e6db74`, numbers `#ae81ff`, comments `#75715e`, success `#a6e22e`, warnings `#fd971f`, info `#66d9ef`.
- `hsl()`, `bgHsl()` and `hslToRgb()` gave 127 where CSS gives 128 for an exact half: `hsl(210, 100, 50)` was `rgb(0, 127, 255)` instead of `rgb(0, 128, 255)`, and the CSS named colors olive, teal and purple came out as `#7f8000`, `#007f80` and `#80007f`. The conversion now uses the CSS Color 4 algorithm and matches what browsers compute. A hue more than one turn away (such as `930` or `-510`) is also reduced to the same angle.

### Documentation
- README examples now compile when copied on their own: the Theme, Semantic, Box and Template plugin examples import `createPigment`, the Template example declares the `name` and `count` it interpolates, and the `createPigment` API reference installs a real plugin (`boxPlugin()`) instead of an undefined `plugin`. Every README example is now run by `tests/readme/readme-examples.test.ts`, which fails when a README block changes without the test.

## [1.3.1] - 2026-12-02

### Fixed
- `gradient()` and `rainbow()` colored each code point, so emoji ZWJ sequences (👨‍👩‍👧), skin-tone modifiers and flags (🇹🇷) were split into separately colored pieces. They now color whole graphemes (via `Intl.Segmenter`, with a code-point fallback where it is missing). The `style:gradient` / `style:rainbow` event handlers, which still split emoji into broken UTF-16 halves, do the same.
- Chained styles that share a close code re-opened in the wrong order inside nested text: in `pigment.red.blue(`a${pigment.green('b')}c`)` the `c` turned red although the chain is blue (the same for `bold.dim` and the builder). Styles that share a close code are now re-opened together, in chain order.
- `box()` measured width per code point, so an emoji ZWJ sequence (👨‍👩‍👧), a flag (🇹🇷) or a skin-tone emoji (👍🏽) widened the border. Width is now measured per grapheme: these take two columns, combining marks none, and an emoji requested with VS16 (❤️) two.
- The root, `/plugins` and `/core` entry points (and their ESM and CommonJS builds) each had their own color-support cache, so `resetColorSupportCache()` from `@oxog/pigment` did not reset what `@oxog/pigment/core` had detected. The cache is now shared by all of them; `/core` still contains no plugin kernel.

## [1.3.0] - 2026-12-02

### Added
- `@oxog/pigment/core`: a lean entry with the standalone stylers (`red`, `bold`, ..., `compose`), color-support detection and the color converters, without the plugin kernel (~2.5 KB gzipped instead of ~15 KB). Libraries that only need basic colors (such as `@oxog/log`) can import it instead of the root entry and stop bundling a second copy of the kernel. It has no runtime dependencies either.

### Fixed
- Standalone stylers did not restore the outer style after a nested one: in `red('a' + blue('b') + 'c')` the `c` lost its color (and `bold('a' + dim('b') + 'c')` lost bold). They now re-open the outer style like `pigment.red(...)` does.
- `gradient()` and `rainbow()` colored each UTF-16 unit, so emoji and other characters outside the BMP were split into broken halves with escape codes between them. They now color whole characters.
- `box()` measured lines with `String#length`, so styled text (escape codes) made the border too wide and CJK or emoji text misaligned it. Lines are now measured in terminal columns: escape codes count zero, East Asian wide characters and emoji two, combining marks zero.

## [1.2.0] - 2026-12-02

### Changed
- No runtime dependencies: `@oxog/plugin` and `@oxog/types` are bundled into the build, JavaScript and type declarations alike, so installing `@oxog/pigment` installs nothing else. The public API and its types are unchanged; `createKernel`, `MaybePromise` and `Unsubscribe` are still exported, now from Pigment's own declarations. Errors thrown by the bundled kernel are instances of a bundled copy of `PluginError`, so `instanceof` against `PluginError` imported from `@oxog/types` is false for them (check `error.name === 'PluginError'` or `error.code === 'PLUGIN_ERROR'`). Because `PigmentKernel` is now Pigment's own copy of the kernel class, a kernel created with `createKernel` from `@oxog/plugin` no longer type-checks as a `PigmentKernel`; use `createKernel` from `@oxog/pigment` for that.
- `engines.node` is `>=18` (was `>=18.0.0`, same range).
- Declares `"sideEffects": false`, so bundlers can drop unused imports.

### Added
- `@oxog/pigment/package.json` is exported.
- TypeScript projects using `moduleResolution: "node"` (node10) now find the types of `@oxog/pigment/plugins` (`typesVersions`).

### Internal
- Tooling follows the shared @oxog standard: TypeScript 5.9 with `noUncheckedIndexedAccess`, the shared ESLint config (tests are linted too), the managed package check (publint, attw, packed-archive imports and type checks) and the managed CI and tag-triggered publish workflows.

## [1.1.1] - 2026-12-01

### Fixed
- Output now follows the color level, as the `level` / `noColor` options and `NO_COLOR` promised: `createPigment({ level: 0 })`, `createPigment({ noColor: true })`, the default `pigment` instance and default export under `NO_COLOR` (or piped output), and the standalone stylers (`red`, `compose(...)`) return plain text instead of ANSI codes. At level 2, `rgb`/`hex`/`hsl` are downsampled to the closest ANSI 256 color; at level 1, `rgb`/`hex`/`hsl`/`ansi256` become the closest of the 16 basic colors. **Behavior change:** code that relied on getting escape codes at level 0 now gets plain text (an existing test asserted the old behavior and was updated).
- The default export (`import chalk from '@oxog/pigment'`) now chains like Chalk (`chalk.bold.blue('x')` was a TypeError), `chalk.rgb()/hex()/ansi256()` return chainable stylers, and setting `chalk.level` changes the output.
- `pigment.builder` was one shared, stateful object, so styles from one `paint()` leaked into the next; every access now returns a new builder. Builders also respect the color level.
- The optional plugins (gradient, theme, semantic, box, template) were unusable: they added no methods. They now add `gradient(start, end)(text)`, `rainbow()`, `theme.keyword()` etc., `success()` / `error()` / `warning()` / `info()` / `debug()`, `box(text, options)` and `` template`...` `` to the instance, following its color level. Install them with `createPigment({ plugins })` or the new `pigment.use(plugin)`; calling a method without its plugin throws a `PluginError` naming the plugin.
- `onInit` hooks of plugins passed to `createPigment()` still run, and plugins can now be added right after creation (the kernel's asynchronous `init()` used to block `use()` while it ran).
- README and llms.txt showed APIs that do not exist (`createPigment().bold()`, `pigment\`...\``, `supportsColor` as an object) and claimed zero dependencies, tree-shaking, a < 3 KB bundle and Chalk drop-in compatibility. They now match the package; measured size is ~15 KB gzipped for the root entry.

### Added
- Types `PigmentInstance`, `PigmentPluginApi`, `ColorInput`, `ThemeColorType`, `BoxOptions`.

## [1.1.0] - 2026-11-30

### Fixed
- `FORCE_COLOR=true` / `FORCE_COLOR=false` produced a color level of `NaN`. FORCE_COLOR now follows Node.js: `''`/`true` → basic colors, `false` → none, numbers → level 0–3.
- `FORCE_COLOR` now takes precedence over `NO_COLOR` (as in Node.js), and an empty `NO_COLOR` is ignored (no-color.org).
- `TERM=dumb` disables colors; `COLORTERM=truecolor`/`24bit` enables truecolor.
- `pigment.red.visible('x')` dropped the chained styles; `visible` is now typed on `Pigment`.
- `Chalk#visible()` returned the text even when colors were disabled; it now returns `''` like chalk.

### Changed
- Depends on `@oxog/plugin` 1.1 and `@oxog/types` 1.1.2.
- Tests are type-checked and linted; `npm test` runs once.

## [1.0.3] - 2026-11-30

### Fixed

- Point root and plugin exports to the ESM, CommonJS and declaration files actually shipped in the npm archive.
- Bundle the ES module kernel dependency for CommonJS consumers.

### Changed

- Check lint, types, source coverage and installed package entry points before publication.

## [1.0.2] - 2026-01-25

### Fixed

- **Nested Styling Bug**: Fixed critical issue where nested color styles would break outer style after inner style ends. Now `pigment.red('Error: ' + pigment.blue('details') + ' here')` correctly restores red color after blue text.
- **`visible` Property**: Fixed `visible` method to correctly return empty string when colors are not supported (was returning text in both cases).
- **Environment Plugin Override**: Fixed `environmentPlugin` overwriting `colorSupport` level set via `createPigment({ level: 3 })` options.
- **Browser Color Detection**: Changed default browser color support from level 3 (TrueColor) to level 1 (basic colors) for safer compatibility with mobile webviews and older browsers.
- **Empty String Optimization**: Empty strings no longer generate unnecessary ANSI codes (`pigment.red('')` now returns `''` instead of `\x1b[31m\x1b[39m`).

### Added

- **`resetColorSupportCache()`**: New utility function to reset cached color support detection, useful for testing when environment variables change.
- **Improved Nesting Algorithm**: Inner style reset codes are now replaced with outer style open codes for proper color restoration.

### Changed

- **Nesting Plugin Simplified**: Removed unused event handler, plugin now only sets the `nesting.enabled` flag for compatibility.
- **Test Coverage**: Increased test count to 692 tests with 100% code coverage.

## [1.0.1] - 2026-01-16

### Fixed

- TypeScript type definitions now correctly bundled with package (`dts: true` in tsup config)
- Fixed `hexToRgb` return type (throws error instead of returning null)
- Fixed `detectColorSupport` and `supportsColor` type signatures to use strict level union
- Fixed proxy context access for type-safe property access
- Fixed v8 coverage configuration to prevent duplicate file reporting

### Changed

- Improved vitest coverage configuration with `all: false` and `clean: true` options
- Updated `PigmentContext.utils` type definitions for stricter type checking

## [1.0.0] - 2026-01-16

### Added

- Initial release of @oxog/pigment
- Chalk-compatible API for terminal styling
- Micro-kernel plugin architecture using @oxog/plugin
- Core plugins:
  - `baseColorsPlugin` - Standard ANSI colors (8 foreground + 8 background)
  - `modifiersPlugin` - Text modifiers (bold, dim, italic, underline, strikethrough, inverse, hidden, reset)
  - `ansi256Plugin` - 256-color palette support
  - `trueColorPlugin` - 24-bit RGB/HSL/Hex color support
  - `nestingPlugin` - Proper ANSI escape code nesting
  - `environmentPlugin` - Automatic color level detection
- Optional plugins:
  - `gradientPlugin` - Smooth color gradients and rainbow effects
  - `themePlugin` - Predefined color themes (monokai, dracula, nord, etc.)
  - `semanticPlugin` - Semantic color methods (success, error, warning, info)
  - `boxPlugin` - Box drawing with multiple border styles
  - `templatePlugin` - Template literal support with color interpolation
- Ecosystem plugin:
  - `pigmentPlugin` - Integration with @oxog ecosystem packages
- Builder pattern API for explicit style composition
- Proxy-based chainable API
- Function composition API
- TypeScript native with full type definitions
- Zero external dependencies (only @oxog/types and @oxog/plugin)
- Support for Node.js 18+
- Automatic color support detection (NO_COLOR, FORCE_COLOR, CI environments)
- Cross-platform support (Windows, macOS, Linux)

### Features

- **Chalk Drop-in Compatibility**: Use pigment as a direct replacement for chalk
- **Plugin System**: Extend functionality with core, optional, or custom plugins
- **Multiple APIs**: Choose between proxy chaining, builder pattern, or function composition
- **Color Levels**: Automatic detection of terminal color capabilities (0-3)
- **Theme Support**: 9 built-in themes for syntax highlighting
- **Gradient Support**: Create smooth color transitions
- **Box Drawing**: ASCII art boxes with multiple border styles

### Technical

- Built with TypeScript 5.x
- Uses Vite/tsup for building
- 100% test coverage with Vitest
- ESM and CommonJS support
- Tree-shakeable exports

## Links

- [Documentation](https://pigment.oxog.dev)
- [GitHub Repository](https://github.com/ersinkoc/pigment)
- [npm Package](https://www.npmjs.com/package/@oxog/pigment)
- [Issue Tracker](https://github.com/ersinkoc/pigment/issues)

[Unreleased]: https://github.com/ersinkoc/pigment/compare/v1.3.5...HEAD
[1.3.5]: https://github.com/ersinkoc/pigment/compare/v1.3.4...v1.3.5
[1.3.4]: https://github.com/ersinkoc/pigment/compare/v1.3.3...v1.3.4
[1.3.3]: https://github.com/ersinkoc/pigment/compare/v1.3.2...v1.3.3
[1.3.2]: https://github.com/ersinkoc/pigment/compare/v1.3.1...v1.3.2
[1.3.1]: https://github.com/ersinkoc/pigment/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/ersinkoc/pigment/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/ersinkoc/pigment/compare/v1.1.1...v1.2.0
[1.0.2]: https://github.com/ersinkoc/pigment/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/ersinkoc/pigment/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/ersinkoc/pigment/releases/tag/v1.0.0
