import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(import.meta.url);

for (const [mode, load] of [['ESM', entry => import(entry)], ['CommonJS', async entry => require(entry)]]) {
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
