import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Disable ESLint rules that conflict with Prettier formatting.
  prettier,
  // The Three.js scene code is imperative by design: animating a frame means
  // mutating GPU resources (materials, geometry attributes) in useFrame/effects.
  // The React-Compiler "immutability" rule treats those as bugs, so we turn it
  // off for the render layer only — UI code still gets the full rule set.
  {
    files: ['src/components/castle/**/*.{ts,tsx}', 'src/components/environment/**/*.{ts,tsx}'],
    rules: {
      'react-hooks/immutability': 'off',
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    // Test coverage output.
    'coverage/**',
  ]),
]);

export default eslintConfig;
