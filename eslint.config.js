// ESLint flat config. Source HTML pages contain Nunjucks, so HTML/ARIA rules
// run on the *rendered* gallery (`pnpm lint:html` after `pnpm build`).
import js from '@eslint/js';
import html from '@html-eslint/eslint-plugin';
import htmlParser from '@html-eslint/parser';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default [
  {
    ignores: [
      '**/node_modules/**',
      'design-system/build/dist/**',
      'prototype/src/data/database.types.ts',
      'magento/**',
      '.lighthouseci/**',
      'playwright-report/**',
      'test-results/**',
      'prototype/src/**/*.html',
      'supabase/**',
      'prototype/dist/assets/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{js,mjs,cjs,ts}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.property.name='toLocaleString']",
          message: 'Use prototype/src/lib/format.ts so prices and dates are always en-GB.',
        },
      ],
    },
  },
  {
    files: ['prototype/dist/**/*.html'],
    plugins: { '@html-eslint': html },
    languageOptions: { parser: htmlParser },
    rules: {
      '@html-eslint/require-lang': 'error',
      '@html-eslint/require-title': 'error',
      '@html-eslint/require-img-alt': 'error',
      '@html-eslint/no-duplicate-id': 'error',
      '@html-eslint/require-button-type': 'error',
      '@html-eslint/no-positive-tabindex': 'error',
      '@html-eslint/no-accesskey-attrs': 'error',
      '@html-eslint/no-obsolete-tags': 'error',
      '@html-eslint/require-meta-viewport': 'error',
      '@html-eslint/require-meta-charset': 'error',
      '@html-eslint/no-target-blank': 'error',
      '@html-eslint/no-skip-heading-levels': 'warn',
      '@html-eslint/no-aria-hidden-body': 'error',
      '@html-eslint/no-invalid-role': 'error',
      '@html-eslint/no-abstract-roles': 'error',
      '@html-eslint/no-redundant-role': 'error',
    },
  },
];
