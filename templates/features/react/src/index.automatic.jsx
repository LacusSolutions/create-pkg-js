// @jsxRuntime automatic
import { useMemo } from 'react';

/**
 * Builds a greeting for a name.
 *
 * @param {string} [name='World'] Person or thing to greet. Default is `'World'`.
 * @returns {string} Greeting message.
 */
export function useGreeting(name = 'World') {
  return useMemo(() => `Hello, ${name}!`, [name]);
}

/**
 * Renders a greeting.
 *
 * @param {{ name?: string }} props Component props.
 * @param {string} [props.name='World'] Person or thing to greet. Default is `'World'`.
 * @returns {JSX.Element} Greeting element.
 */
export function SayHi({ name = 'World' }) {
  return <span>{useGreeting(name)}</span>;
}
