import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { CodeBlock } from '@/components/code/CodeBlock';

const installCode = `npm install @oxog/pigment`;

const basicUsageCode = `import { pigment } from '@oxog/pigment';

// Basic styling
console.log(pigment.red('Red text'));
console.log(pigment.bold.green('Bold green'));
console.log(pigment.bgBlue.white('White on blue'));

// Chaining styles
console.log(pigment.bold.italic.underline.cyan('Styled text'));

// Extended colors
console.log(pigment.hex('#FF6B6B')('Custom hex color'));
console.log(pigment.rgb(255, 136, 0)('RGB orange'));
console.log(pigment.hsl(120, 100, 50)('HSL green'));`;

const chalkMigrationCode = `// Before (Chalk)
import chalk from 'chalk';
console.log(chalk.red.bold('Error!'));

// After (Pigment): the default export chains like Chalk
import chalk from '@oxog/pigment';
console.log(chalk.red.bold('Error!'));

// ...and so does the pigment instance
import { pigment } from '@oxog/pigment';
console.log(pigment.red.bold('Error!'));`;

export function Introduction() {
  return (
    <div className="max-w-4xl">
      <h1 className="text-4xl font-bold mb-4">Introduction</h1>
      <p className="text-xl text-muted-foreground mb-8">
        @oxog/pigment is a terminal styling library with a micro-kernel plugin architecture
        and a Chalk-style chainable API.
      </p>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold mb-4">Features</h2>
        <ul className="space-y-2 text-muted-foreground">
          <li className="flex items-start gap-2">
            <span className="text-primary">•</span>
            <span><strong className="text-foreground">No Third-Party Dependencies:</strong> Only @oxog/plugin and @oxog/types</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary">•</span>
            <span><strong className="text-foreground">Plugin Architecture:</strong> Every instance runs on an @oxog/plugin micro-kernel</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary">•</span>
            <span><strong className="text-foreground">Full Color Support:</strong> 16 colors, 256 colors, and true color (RGB/HEX/HSL)</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary">•</span>
            <span><strong className="text-foreground">TypeScript Native:</strong> Written in TypeScript with strict mode</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary">•</span>
            <span><strong className="text-foreground">Chalk-Style API:</strong> Chalk's style names, chainable on the pigment instance</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary">•</span>
            <span><strong className="text-foreground">Function Composition:</strong> Standalone stylers and compose()</span>
          </li>
        </ul>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold mb-4">Installation</h2>
        <CodeBlock code={installCode} language="bash" filename="terminal" />
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold mb-4">Basic Usage</h2>
        <CodeBlock code={basicUsageCode} language="typescript" filename="example.ts" />
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold mb-4">Chalk Migration</h2>
        <p className="text-muted-foreground mb-4">
          The default export and the <code className="px-1 rounded bg-muted font-mono text-sm">pigment</code> instance use the
          same style names as Chalk and chain the same way:
        </p>
        <CodeBlock code={chalkMigrationCode} language="typescript" filename="migration.ts" />
        <p className="text-muted-foreground mt-4">
          Pigment is close to Chalk v5 but not a full drop-in replacement:
        </p>
        <ul className="space-y-2 text-muted-foreground mt-2">
          <li className="flex items-start gap-2">
            <span className="text-primary">•</span>
            <span>
              There are no <code className="font-mono text-sm">Chalk</code>, <code className="font-mono text-sm">chalkStderr</code> or{' '}
              <code className="font-mono text-sm">modifierNames</code> exports, and no tagged templates (use{' '}
              <Link to="/plugins" className="text-primary hover:underline">templatePlugin</Link>).
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary">•</span>
            <span>
              Like Chalk, output follows the color level: plain text at level 0, and true colors are downsampled at levels 1-2;{' '}
              <code className="font-mono text-sm">chalk.level</code> can be set. Detection details differ slightly; see{' '}
              <Link to="/api" className="text-primary hover:underline">Color Levels</Link>.
            </span>
          </li>
        </ul>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold mb-4">@oxog Ecosystem</h2>
        <p className="text-muted-foreground mb-4">
          @oxog/pigment is part of the @oxog ecosystem, a family of TypeScript packages
          built on a shared plugin kernel and shared types.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-lg border border-border bg-card">
            <h3 className="font-semibold mb-2">@oxog/types</h3>
            <p className="text-sm text-muted-foreground">Core type definitions shared across @oxog packages</p>
          </div>
          <div className="p-4 rounded-lg border border-border bg-card">
            <h3 className="font-semibold mb-2">@oxog/plugin</h3>
            <p className="text-sm text-muted-foreground">Micro-kernel plugin system for extensibility</p>
          </div>
        </div>
      </section>

      {/* Navigation */}
      <div className="flex justify-between pt-8 border-t border-border">
        <div />
        <Link
          to="/docs/installation"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          Installation
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
