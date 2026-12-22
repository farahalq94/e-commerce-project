const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*'],
    // TypeScript resolves the @/ and @shared/ paths; let it report bad ones.
    rules: { 'import/no-unresolved': 'off' },
  },
]);
