import tseslint from 'typescript-eslint';
import { oxogConfig } from './eslint.base.mjs';

export default [
  ...oxogConfig({
    // Consumer-side type fixtures: they import '@oxog/pigment' and are
    // type-checked against the packed archive by tests/package/types.mjs.
    ignores: ['tests/package/*.{mts,cts}'],
  }),
  {
    // The base config's plain-JS block replaces `languageOptions`, which drops
    // the `parserOptions` that turn off type-aware parsing; restore them so
    // .mjs files outside the tsconfig projects can be linted.
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: { parserOptions: tseslint.configs.disableTypeChecked.languageOptions.parserOptions },
  },
];
