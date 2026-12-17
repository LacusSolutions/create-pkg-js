import { useMemo, type ReactElement } from 'react';

/**
 * Builds a greeting for a name.
 *
 * @param name Person or thing to greet. Defaults to `'World'`.
 * @returns Greeting message.
 */
export function useGreeting(name = 'World'): string {
  return useMemo(() => `Hello, ${name}!`, [name]);
}

/**
 * Renders a greeting.
 *
 * @param props Component props.
 * @param props.name Person or thing to greet. Defaults to `'World'`.
 * @returns Greeting element.
 */
export function SayHi({ name = 'World' }: { name?: string }): ReactElement {
  return <span>{useGreeting(name)}</span>;
}
