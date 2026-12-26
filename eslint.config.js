import js from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier';
import noUnsanitized from 'eslint-plugin-no-unsanitized';
import security from 'eslint-plugin-security';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const unsafeDomMessage =
  'Do not write untrusted data with innerHTML, outerHTML, insertAdjacentHTML, or document.write. Use textContent or DOM APIs.';

export default tseslint.config(
  {
    ignores: [
      '.output/**',
      '.wxt/**',
      'node_modules/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
      'dist/**',
      'docs-site/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  security.configs.recommended,
  {
    files: ['**/*.{ts,js,mjs,cjs}'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.webextensions,
        ...globals.node,
      },
    },
    plugins: {
      'no-unsanitized': noUnsanitized,
    },
    rules: {
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-script-url': 'error',
      'no-unsanitized/method': 'error',
      'no-unsanitized/property': 'error',
      'security/detect-eval-with-expression': 'error',
      'security/detect-non-literal-require': 'error',
      'security/detect-unsafe-regex': 'error',
      'security/detect-buffer-noassert': 'error',
      'security/detect-child-process': 'error',
      'security/detect-disable-mustache-escape': 'error',
      'security/detect-no-csrf-before-method-override': 'error',
      'security/detect-non-literal-fs-filename': 'off',
      'security/detect-object-injection': 'off',
      'security/detect-possible-timing-attacks': 'off',
      'no-restricted-properties': [
        'error',
        { object: 'document', property: 'write', message: unsafeDomMessage },
        { object: 'document', property: 'writeln', message: unsafeDomMessage },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "AssignmentExpression[left.property.name='innerHTML'], AssignmentExpression[left.property.name='outerHTML'], AssignmentExpression[left.property.value='innerHTML'], AssignmentExpression[left.property.value='outerHTML'], AssignmentExpression[left.property.name='srcdoc'], AssignmentExpression[left.property.value='srcdoc']",
          message: unsafeDomMessage,
        },
        {
          selector:
            "CallExpression[callee.property.name='insertAdjacentHTML'], CallExpression[callee.property.value='insertAdjacentHTML']",
          message: unsafeDomMessage,
        },
        {
          selector:
            "CallExpression[callee.property.name='setAttribute'][arguments.0.value=/^on/i], CallExpression[callee.property.value='setAttribute'][arguments.0.value=/^on/i]",
          message: 'Do not set inline event handler attributes.',
        },
        {
          selector:
            "CallExpression[callee.property.name='assign'] ObjectExpression Property[key.name='innerHTML'], CallExpression[callee.property.name='assign'] ObjectExpression Property[key.value='innerHTML']",
          message: unsafeDomMessage,
        },
        {
          selector: "CallExpression[callee.name='eval']",
          message: 'eval is forbidden. MV3 CSP blocks remote and dynamic code.',
        },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['e2e/**/*.ts', 'playwright.config.ts'],
    rules: {
      'security/detect-child-process': 'off',
    },
  },
  eslintConfigPrettier,
);
