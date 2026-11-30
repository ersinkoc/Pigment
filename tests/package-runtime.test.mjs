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
}
