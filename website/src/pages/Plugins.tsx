import { CodeBlock } from '@/components/code/CodeBlock';
import { Puzzle, Zap, Palette, Box, FileCode, Sparkles } from 'lucide-react';

const pluginArchitectureCode = `import { createPigment } from '@oxog/pigment';

// Every instance runs on its own @oxog/plugin kernel.
// createPigment() installs six core plugins on it:
//   base-colors, modifiers, ansi256, true-color, nesting, environment
// and then any extra plugins passed in \`plugins\`.
const p = createPigment();

console.log(p.level); // color level detected for this process (0-3)`;

const corePluginsCode = `import { pigment } from '@oxog/pigment';

// Base colors
console.log(pigment.red('Red text'));
console.log(pigment.bgBlue('Blue background'));

// Modifiers
console.log(pigment.bold('Bold text'));
console.log(pigment.italic('Italic text'));

// True color
console.log(pigment.hex('#FF6B6B')('Hex color'));
console.log(pigment.rgb(255, 100, 0)('RGB color'));
console.log(pigment.hsl(200, 100, 50)('HSL color'));

// ANSI 256
console.log(pigment.ansi256(196)('256 palette color'));`;

const optionalPluginsCode = `import { createPigment } from '@oxog/pigment';
import { themePlugin, boxPlugin } from '@oxog/pigment/plugins';

// Optional plugins are installed on the instance's kernel...
const p = createPigment({
  plugins: [
    themePlugin({ preset: 'dracula' }),
    boxPlugin({ border: 'rounded', padding: 1 }),
  ],
});

// ...but they add no methods to \`p\`: there is no p.box() or p.theme.
console.log(p.red('Styling works as usual'));`;

const ecosystemPluginCode = `import { createKernel } from '@oxog/pigment';
import type { Pigment } from '@oxog/pigment';
import { pigmentPlugin } from '@oxog/pigment/plugins';

// pigmentPlugin attaches a pigment instance to your own kernel
const kernel = createKernel();
kernel.use(pigmentPlugin({ level: 3 }));
await kernel.init();

const { pigment } = kernel as typeof kernel & { pigment: Pigment };
console.log(pigment.green('Styled through the kernel'));`;

const customPluginCode = `import { createPigment } from '@oxog/pigment';
import type { Plugin, PigmentContext } from '@oxog/pigment';

// A plugin receives the instance's kernel in install()
const levelReporter: Plugin<PigmentContext> = {
  name: 'level-reporter',
  version: '1.0.0',
  install(kernel) {
    console.log('color level:', kernel.getContext().level);
  },
};

const p = createPigment({ level: 3, plugins: [levelReporter] });
// logs "color level: 3"

console.log(p.cyan('Custom plugin installed'));`;

const corePlugins = [
  {
    icon: Palette,
    name: 'base-colors',
    description: 'Publishes the 16 foreground and background color codes to the kernel context',
  },
  {
    icon: Zap,
    name: 'modifiers',
    description: 'Publishes the modifier codes (bold, dim, italic, underline, ...) to the context',
  },
  {
    icon: Box,
    name: 'ansi256',
    description: 'Validates ANSI 256 codes (0-255) and records 256-color support',
  },
  {
    icon: Sparkles,
    name: 'true-color',
    description: 'Validates RGB / HEX / HSL input and records true-color support',
  },
  {
    icon: FileCode,
    name: 'nesting',
    description: 'Marks nesting as enabled; restoring outer styles is built into every styler',
  },
  {
    icon: Puzzle,
    name: 'environment',
    description: 'Records NO_COLOR, FORCE_COLOR, CI and TERM in the kernel context',
  },
];

const optionalPlugins = [
  {
    name: 'gradientPlugin',
    description: 'Registers style:gradient and style:rainbow kernel events',
    presets: ['steps?: number'],
  },
  {
    name: 'themePlugin',
    description: 'Registers style:theme events backed by a color preset or custom colors',
    presets: ['monokai', 'dracula', 'nord', 'github', 'vscode', 'tokyo-night', 'catppuccin', 'one-dark', 'solarized'],
  },
  {
    name: 'semanticPlugin',
    description: 'Registers style:success / error / warning / info / debug events with hex colors you can override',
    presets: ['success', 'error', 'warning', 'info', 'debug'],
  },
  {
    name: 'boxPlugin',
    description: 'Registers a style:box event that draws a border around text',
    presets: ['single', 'double', 'rounded', 'bold', 'classic'],
  },
  {
    name: 'templatePlugin',
    description: 'Registers a style:template event for tagged-template input',
    presets: [],
  },
];

export function Plugins() {
  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <h1 className="text-4xl font-bold mb-4">Plugins</h1>
      <p className="text-xl text-muted-foreground mb-8">
        @oxog/pigment is built on the @oxog/plugin micro-kernel. Every instance has its own kernel and plugins.
      </p>

      {/* Architecture */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold mb-4">Plugin Architecture</h2>
        <p className="text-muted-foreground mb-4">
          The style methods (colors, modifiers, hex/rgb/hsl, ansi256) are built into every instance.
          The core plugins publish color tables and environment information into the kernel context,
          and extra plugins can be installed through the <code className="px-1 rounded bg-muted font-mono text-sm">plugins</code> option.
        </p>
        <CodeBlock code={pluginArchitectureCode} language="typescript" filename="architecture.ts" />
      </section>

      {/* Core Plugins */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold mb-4">Core Plugins</h2>
        <p className="text-muted-foreground mb-4">
          These plugins are always installed by <code className="px-1 rounded bg-muted font-mono text-sm">createPigment()</code>.
          They are also exported from <code className="px-1 rounded bg-muted font-mono text-sm">@oxog/pigment/plugins</code>.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {corePlugins.map((plugin) => (
            <div
              key={plugin.name}
              className="p-4 rounded-lg border border-border bg-card"
            >
              <div className="flex items-center gap-2 mb-2">
                <plugin.icon className="w-5 h-5 text-primary" />
                <h3 className="font-semibold font-mono">{plugin.name}</h3>
              </div>
              <p className="text-sm text-muted-foreground">{plugin.description}</p>
            </div>
          ))}
        </div>
        <CodeBlock code={corePluginsCode} language="typescript" filename="core-plugins.ts" />
      </section>

      {/* Optional Plugins */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold mb-4">Optional Plugins</h2>
        <p className="text-muted-foreground mb-4">
          These plugins are exported from <code className="px-1 rounded bg-muted font-mono text-sm">@oxog/pigment/plugins</code>.
          Each one registers event handlers on the instance's kernel.
        </p>
        <div className="p-4 rounded-lg border border-border bg-card mb-6">
          <p className="text-sm text-muted-foreground">
            <strong className="text-foreground">Current limitation (1.1.0):</strong> a Pigment instance does not expose its kernel,
            and kernel events do not return values, so the output of these handlers cannot be read through the public API.
            Installing them does not add methods such as <code className="font-mono">box()</code> or{' '}
            <code className="font-mono">gradient()</code> to the instance.
          </p>
        </div>

        <div className="space-y-4 mb-6">
          {optionalPlugins.map((plugin) => (
            <div
              key={plugin.name}
              className="p-4 rounded-lg border border-border bg-card"
            >
              <h3 className="font-semibold font-mono text-primary mb-2">{plugin.name}</h3>
              <p className="text-sm text-muted-foreground mb-2">{plugin.description}</p>
              {plugin.presets.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {plugin.presets.map((preset) => (
                    <span
                      key={preset}
                      className="px-2 py-0.5 text-xs rounded bg-muted font-mono"
                    >
                      {preset}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        <CodeBlock code={optionalPluginsCode} language="typescript" filename="optional-plugins.ts" />
      </section>

      {/* Ecosystem Plugin */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold mb-4">Ecosystem Plugin</h2>
        <p className="text-muted-foreground mb-4">
          <code className="px-1 rounded bg-muted font-mono text-sm">pigmentPlugin()</code> is for other @oxog/plugin kernels:
          it attaches a <code className="px-1 rounded bg-muted font-mono text-sm">pigment</code> instance to the kernel it is installed on.
        </p>
        <CodeBlock code={ecosystemPluginCode} language="typescript" filename="ecosystem-plugin.ts" />
      </section>

      {/* Custom Plugins */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold mb-4">Creating Custom Plugins</h2>
        <p className="text-muted-foreground mb-4">
          A plugin is an object with a name, a version and an <code className="px-1 rounded bg-muted font-mono text-sm">install(kernel)</code> hook.
          The kernel gives access to the shared context:
        </p>
        <CodeBlock code={customPluginCode} language="typescript" filename="custom-plugin.ts" />
      </section>
    </div>
  );
}
