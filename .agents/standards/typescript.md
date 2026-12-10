# TypeScript standards

## Compiler and types

- Strict mode is on; keep it on. Do not weaken `tsconfig.json`.
- No `any` in new code. Use `unknown` for untrusted input and narrow it explicitly.
- Use `interface` for object shapes and `type` for unions, aliases, and mapped types.
- Give exported functions explicit return types.
- Use `import { type X }` or `import type` for type-only imports.
- Prefer `readonly` arrays for inputs that are not mutated.

## Modules and exports

- One responsibility per module, named after it.
- `src/index.ts` is the only public barrel. Do not re-export internals from other files.
- Export a symbol only when it is part of the tested public API.
- Avoid default exports. The package exposes named exports only.
- Keep imports ordered and grouped by the root ESLint configuration.

## Functions and errors

- Prefer small, pure functions with injected dependencies.
- Function declarations for named functions; arrow functions are acceptable for callbacks.
- Throw `Error` with actionable messages, including the offending argument or option.
- Catch only where you can add context or recover; do not swallow errors.

## Naming

- Functions and variables: `camelCase` (`detectRuntime`, `invokerFor`).
- Types and interfaces: `PascalCase` (`PackageManagerInfo`, `CliIO`).
- Constants: `UPPER_SNAKE_CASE` (`DEFAULT_INVOKER`, `HELP_TEXT`).
- Files: `kebab-case` (`environment.ts`, `args.test.ts`).
- Booleans read as predicates: `isInteractive`, `shouldRelaunchWithBun`.

## Documentation and formatting

- Add JSDoc to every exported function, type, and constant that carries behavior or a contract. Document parameters, return values, and thrown errors.
- Keep comments about intent, constraints, and non-obvious behavior. Do not narrate the code.
- Formatting is owned by the root `eslint.config.mjs` (ESLint + Prettier). Run `bun run lint:fix` rather than formatting by hand.
- Semicolons, single quotes, trailing commas, and two-space indentation are enforced by the formatter.
