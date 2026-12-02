import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

// Run by scripts/check-package.mjs in a scratch project where the packed archive is installed.
const require = createRequire(import.meta.url);

test('the archive has no runtime dependencies: shared @oxog code is bundled', () => {
  const manifest = JSON.parse(readFileSync(require.resolve('@oxog/pigment/package.json'), 'utf8'));
  assert.deepEqual(Object.keys(manifest.dependencies ?? {}), []);
  for (const name of ['@oxog/plugin', '@oxog/types']) {
    assert.throws(
      () => require.resolve(name),
      { code: 'MODULE_NOT_FOUND' },
      `${name} must not be installed`
    );
  }
});

for (const [mode, load] of [
  ['ESM', (entry) => import(entry)],
  ['CommonJS', async (entry) => require(entry)],
]) {
  test(`${mode} loads the root and plugin entry and applies ANSI red`, async () => {
    const { createPigment } = await load('@oxog/pigment');
    const { baseColorsPlugin } = await load('@oxog/pigment/plugins');
    assert.equal(baseColorsPlugin().name, 'base-colors');
    assert.equal(createPigment({ level: 1 }).red('package'), '\u001b[31mpackage\u001b[39m');
  });

  test(`${mode} instances use optional plugins from the plugins entry`, async () => {
    const { createPigment } = await load('@oxog/pigment');
    const { semanticPlugin, templatePlugin } = await load('@oxog/pigment/plugins');
    const pigment = createPigment({ level: 1, plugins: [semanticPlugin({ success: '#00ff00' })] });
    assert.equal(pigment.success('ok'), '\u001b[92mok\u001b[39m');
    assert.equal(pigment.use(templatePlugin()).template`{red x}`, '\u001b[31mx\u001b[39m');
  });
}

test('an ESM instance uses a plugin loaded with require()', async () => {
  const { createPigment } = await import('@oxog/pigment');
  const { boxPlugin } = require('@oxog/pigment/plugins');
  assert.equal(createPigment({ level: 0, plugins: [boxPlugin()] }).box('x'), '┌───┐\n│ x │\n└───┘');
});

for (const [mode, load] of [
  ['ESM', (entry) => import(entry)],
  ['CommonJS', async (entry) => require(entry)],
]) {
  test(`${mode} core entry styles text without the plugin kernel`, async () => {
    const core = await load('@oxog/pigment/core');
    assert.equal(typeof core.createPigment, 'undefined');
    const file = require
      .resolve('@oxog/pigment/core')
      .replace(/\.cjs$/, mode === 'ESM' ? '.js' : '.cjs');
    assert.doesNotMatch(readFileSync(file, 'utf8'), /PluginError|createKernel/);
    core.resetColorSupportCache();
    const saved = process.env.FORCE_COLOR;
    process.env.FORCE_COLOR = '1';
    try {
      assert.equal(
        core.red(`a${core.blue('b')}c`),
        '\u001b[31ma\u001b[34mb\u001b[39m\u001b[31mc\u001b[39m'
      );
    } finally {
      if (saved === undefined) delete process.env.FORCE_COLOR;
      else process.env.FORCE_COLOR = saved;
      core.resetColorSupportCache();
    }
  });
}

test('a PluginError from any entry or build is instanceof the root export', async () => {
  const esm = await import('@oxog/pigment');
  const cjs = require('@oxog/pigment');
  assert.equal(esm.PluginError, cjs.PluginError);
  for (const { pigmentPlugin } of [
    await import('@oxog/pigment/plugins'),
    require('@oxog/pigment/plugins'),
  ]) {
    const kernel = esm.createKernel();
    kernel.use(pigmentPlugin());
    assert.throws(() => kernel.pigment.box('x'), esm.PluginError);
    assert.throws(() => kernel.pigment.box('x'), esm.PigmentError);
  }
});

test('the root, /plugins and /core entries share one color-support cache', async () => {
  const root = await import('@oxog/pigment');
  const core = require('@oxog/pigment/core');
  const saved = process.env.FORCE_COLOR;
  try {
    process.env.FORCE_COLOR = '0';
    core.resetColorSupportCache();
    assert.equal(core.detectColorSupport().level, 0);
    process.env.FORCE_COLOR = '2';
    root.resetColorSupportCache();
    assert.equal(core.detectColorSupport().level, 2);
  } finally {
    if (saved === undefined) delete process.env.FORCE_COLOR;
    else process.env.FORCE_COLOR = saved;
    root.resetColorSupportCache();
  }
});
