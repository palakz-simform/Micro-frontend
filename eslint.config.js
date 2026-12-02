// One ESLint flat config for the whole monorepo
import { defineConfig } from 'eslint/config'
import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import prettier from 'eslint-config-prettier'

export default defineConfig(
  // Never lint build output or dependencies
  { ignores: ['**/dist/**', '**/node_modules/**'] },

  // Base JS + TypeScript recommended rules
  js.configs.recommended,
  tseslint.configs.recommended,

  // React source files: browser globals + hooks rules
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },

  // Config files (webpack, etc.) run in Node
  {
    files: ['**/*.config.{js,cjs,mjs}', '**/webpack.*.js'],
    languageOptions: { globals: globals.node },
  },

  // Last: turn off style rules that Prettier owns
  prettier,
)
