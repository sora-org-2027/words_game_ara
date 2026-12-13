import js from '@eslint/js';
import globals from 'globals';

export default [
  {
    ignores: [
      'public/**',
      'dist/**',
      'coverage/**',
      'history/**',
      'docs/**',
      'tools/voice/.venv/**',
      '.browser-profile/**',
      'journal.md',
      'CLAUDE.md',
      'AGENTS.md',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.js', '**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
      },
    },
  },
];
