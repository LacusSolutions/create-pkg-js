# Dependency and resource standards

## The rule

Every third-party package and every platform resource (filesystem, process spawning, terminal) is isolated behind an application-owned interface in its own module under `src/lib/`.

Application modules import interfaces and factories from `src/lib/`. They never import the package directly. The dependency appears in exactly one module, so replacing or removing it is a local change.

```text
src/lib/logger.ts       → Logger interface + createConsolaLogger()
src/lib/prompts.ts      → Prompter interface + createClackPrompter()
src/lib/commands.ts     → CommandRunner interface + createCommandRunner()
src/...                 → imports { type Logger } from './lib/logger'
```

## Contract design

- **Depend on the application's vocabulary, not the library's.** The interface uses project terms (`CommandRunner`, `Logger`, `Prompter`) and project types. Never re-export a library type or symbol from a contract.
- **Segregate interfaces.** Define the smallest contract each consumer needs; do not expose the library's full API. A module that only fails a spinner does not need the spinner's text setter.
- **Make the contract injectable.** Consumers accept the interface as a parameter or through `CliDependencies`, and default to the real factory only at the process boundary (`src/bin.ts`, `src/cli.ts`).
- **Translate errors and cancellation at the boundary.** The wrapper turns library-specific signals (cancellation symbols, exit-code errors, ENOENT codes) into the behavior the application expects.
- **Support the dual runtime.** A wrapper must behave the same on Node.js and Bun. Do not leak Bun-only or Node-only values through the interface.

## Module shape

Use the functional style: an exported interface plus a `create*` factory that returns an object. Do not export classes, and do not export the library's types.

```typescript
import { dependency } from 'some-package';

/**
 * What the application needs from the resource.
 */
export interface Resource {
  doThing: (input: string) => Promise<void>;
}

/**
 * Builds the resource used by the executable.
 *
 * @returns An implementation backed by `some-package`.
 */
export function createResource(): Resource {
  return {
    doThing: async (input) => {
      await dependency(input);
    },
  };
}
```

- Name the file after the capability (`logger.ts`, `spinner.ts`, `glob.ts`), not always after the package.
- The real factory is the only place that imports the package.
- Keep the implementation private; no helper that reveals library types.
- Add JSDoc to the interface, every member, and the factory, following `.agents/standards/typescript.md`.

## Tests

- One test file per module under `tests/lib/`, named `<module>.test.ts`.
- Test the real factory where it can run deterministically on both runtimes.
- Use the wrapper's own options (silent renderers, temp directories, fake commands) instead of mocking modules.
- Consumers are tested through fakes that implement the interface, as `tests/helpers/fakes.ts` already does for `CliIO`, `FileSystem`, and `CommandRunner`.

## Change procedure

1. Add or update the interface and implementation in `src/lib/<capability>.ts`.
2. Add `tests/lib/<capability>.test.ts`.
3. Migrate every consumer to the interface; remove the direct package import.
4. Update the module map in `.agents/context/architecture.md` and `docs/architecture.md` when a module is added, moved, or renamed.
5. Commit one dependency per commit, with its tests and consumer migration.

## Guardrails

- A direct import of a runtime dependency outside `src/lib/` is a bug.
- Do not add a dependency without a wrapper, even if it is not used yet: the boundary exists before the first consumer.
- Do not re-export a wrapper from `src/index.ts`; the public surface stays the CLI API defined in `tests/exports.test.ts`.
- Do not wrap Node.js built-ins in a package-shaped interface; `src/lib/filesystem.ts` is the platform boundary and the same rules apply.
- If a package is abandoned or replaced, only its `src/lib` module and that module's tests should need to change.
