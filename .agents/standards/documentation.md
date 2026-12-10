# Documentation standards

## Where documentation lives

- `README.md` is the npm and GitHub landing page. Keep it user-facing: what the package does, requirements, usage, options, and links.
- `docs/` holds human-facing guides: contributing, development, architecture, testing, and releasing.
- `.agents/` holds agent-facing rules, standards, context, skills, roles, and gates.
- `AGENTS.md` is the short index for agents. It should stay under 100 lines and link to detail instead of inlining it.

## Keeping it true

- Update the README options table and examples when user-visible behavior changes.
- Update `docs/` when setup, architecture, tests, or release flow changes.
- Update `.agents/` and `AGENTS.md` when a convention or boundary changes.
- Do not claim a feature exists before it does. The project is currently a proof of concept.
- Prefer links to a single source of truth over copying the same rule into several files.

## Style

- Write direct, concrete prose. Prefer short sentences and examples over adjectives.
- Use fenced code blocks with a language tag.
- Use relative links inside the repository. Verify links that must render outside GitHub (for example, on npm) after publishing.
- Keep tables small and scannable; move detail into prose below them.

## Public API

- Add JSDoc to every exported symbol and every exported type that carries a contract.
- Document parameters, return values, thrown errors, and injected dependencies.
- Keep comments about why and constraints; let the code show what happens.
