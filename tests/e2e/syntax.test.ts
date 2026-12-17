import { describe, expect, it } from 'bun:test';

import { assertGeneratedFileSyntax } from './helpers/syntax';

describe('generated file syntax validation', () => {
  describe('when files are valid', () => {
    it('accepts JavaScript, TypeScript, JSX, TSX, MJS, and JSON variants', () => {
      const files = new Map([
        ['.releaserc', '{ "branches": ["main"] }'],
        ['src/index.js', 'export function sayHi() { return "Hi"; }\n'],
        ['tsconfig.json', '{ "compilerOptions": { "strict": true } }'],
        ['eslint.config.mjs', "export default { ignores: ['dist'] };\n"],
        ['jest.config.js', 'export default { testEnvironment: "node" };\n'],
        ['src/index.ts', 'export function sayHi(): string { return "Hi"; }\n'],
        ['.commitlintrc', '{ "extends": ["@commitlint/config-conventional"] }'],
        ['src/index.jsx', 'export function SayHi() { return <span>Hi</span>; }\n'],
        ['src/index.tsx', 'export function SayHi(): JSX.Element { return <span>Hi</span>; }\n'],
      ]);

      expect(() => assertGeneratedFileSyntax(files)).not.toThrow();
    });
  });

  describe('when files have syntax errors', () => {
    it('rejects invalid scripts and JSON artifacts', () => {
      const files = new Map([
        ['bad.mjs', 'export const =;'],
        ['broken.json', '{ "name": }'],
        ['.releaserc', '{ "branches": [ }'],
        ['bad-react.tsx', 'export function Bad( { return <div />;'],
      ]);

      expect(() => assertGeneratedFileSyntax(files)).toThrow('Generated files have syntax errors:');
    });
  });
});
