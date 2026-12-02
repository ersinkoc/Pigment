// Run by scripts/check-package.mjs in a scratch project where the packed archive
// is installed (without @oxog/plugin or @oxog/types): type-checks the consumer
// fixtures next to this file against the archive's declarations, for ESM and
// CommonJS consumers.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// npm sets npm_package_json for `npm run test:package` (and prepublishOnly).
const manifest = process.env.npm_package_json;
if (!manifest) {
  throw new Error(
    'Run the package check with `npm run test:package`: tests/package/types.mjs needs npm_package_json to find the repo'
  );
}
const root = dirname(manifest);
const fixtures = ['import.mts', 'require.cts'];
for (const name of fixtures) {
  writeFileSync(name, readFileSync(join(root, 'tests/package', name)));
}
execFileSync(
  process.execPath,
  [
    join(root, 'node_modules/typescript/bin/tsc'),
    '--noEmit',
    '--strict',
    '--module',
    'NodeNext',
    '--moduleResolution',
    'NodeNext',
    '--verbatimModuleSyntax',
    '--types',
    'node',
    '--typeRoots',
    join(root, 'node_modules/@types'),
    ...fixtures,
  ],
  { stdio: 'inherit' }
);
console.log('Consumer type fixtures ok');
