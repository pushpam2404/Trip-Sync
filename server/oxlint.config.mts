import cloudflare from '@cloudflare/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [cloudflare],
  env: cloudflare.env,
  ignorePatterns: [...(cloudflare.ignorePatterns ?? []), 'dist/**'],
  rules: {
    // Temporary baseline disables; re-enable one rule per commit.
    'quality/no-chained-type-assertions': 'off',
    'quality/no-unknown-returns': 'off',
    'quality/no-widen-then-assert': 'off',
    'typescript/no-explicit-any': 'off',
    'typescript/no-floating-promises': 'off',
    'typescript/no-misused-promises': 'off',
    'typescript/no-non-null-assertion': 'off',
    'typescript/no-unsafe-argument': 'off',
    'typescript/no-unsafe-assignment': 'off',
    'typescript/no-unsafe-call': 'off',
    'typescript/no-unsafe-member-access': 'off',
    'typescript/no-unsafe-return': 'off',
    'typescript/no-unsafe-type-assertion': 'off',
    'typescript/use-unknown-in-catch-callback-variable': 'off',
    // server/tsconfig.json targets es2016, which lacks String#replaceAll in TS lib.
    'unicorn/prefer-string-replace-all': 'off',
    // server compiles to CommonJS ("module": "commonjs"), which forbids top-level await.
    'unicorn/prefer-top-level-await': 'off',
  },
  overrides: [
    {
      files: ['**/*.{ts,tsx,mts,cts}'],
      rules: {
        'typescript/no-floating-promises': 'off',
      },
    },
    {
      // Startup, CLI seeding, and server error logging rely on console output.
      files: [
        'api/index.ts',
        'src/index.ts',
        'src/config/db.ts',
        'src/scripts/seed-demo.ts',
        'src/controllers/sakhaController.ts',
        'src/middleware/errorHandler.ts',
      ],
      rules: {
        'no-console': 'off',
      },
    },
  ],
});
