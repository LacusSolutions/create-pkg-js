import { spawn } from 'node:child_process';
import { stripVTControlCharacters } from 'node:util';

import { buildCliInvocation, type RuntimeKind } from './process';

export interface PtyStep {
  expect: string;
  send?: readonly string[] | string;
}

export interface PtyOptions {
  args: readonly string[];
  cwd: string;
  env?: NodeJS.ProcessEnv;
  runtime?: RuntimeKind;
  steps: readonly PtyStep[];
  timeoutMs?: number;
}

export interface PtyResult {
  exitCode: null | number;
  output: string;
  plainOutput: string;
}

function quoteShell(value: string): string {
  return `'${value.replaceAll("'", `'\\''`)}'`;
}

function scriptArguments(shellCommand: string): string[] {
  if (process.platform === 'darwin') {
    return ['-q', '/dev/null', '/bin/sh', '-c', shellCommand];
  }

  return ['-qec', shellCommand, '/dev/null'];
}

function wait(delayMs: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, delayMs);
  });
}

/**
 * Runs the built CLI under a pseudo-terminal and replies to prompts in order.
 *
 * The POSIX `script` utility allocates the terminal; its window is sized first
 * so wrapped prompt text stays searchable after stripping ANSI codes.
 *
 * @param options Process options and ordered prompt interactions.
 * @returns Exit status and terminal output.
 * @throws {Error} When a prompt never appears, the process exits early, or it
 *   times out.
 */
export async function runCliInPty({
  args,
  cwd,
  env,
  runtime = 'bun',
  steps,
  timeoutMs = 20_000,
}: PtyOptions): Promise<PtyResult> {
  if (process.platform === 'win32') {
    throw new Error('Interactive PTY tests require a POSIX terminal');
  }

  const invocation = buildCliInvocation(runtime, args);
  const shellCommand = [
    'stty cols 140 rows 50',
    `exec ${[invocation.command, ...invocation.args].map(quoteShell).join(' ')}`,
  ].join('; ');
  const child = spawn('script', scriptArguments(shellCommand), {
    cwd,
    env,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let stdout = '';
  let stderr = '';
  let exited = false;

  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', (chunk: string) => {
    stdout += chunk;
  });
  child.stderr.on('data', (chunk: string) => {
    stderr += chunk;
  });

  const exitPromise = new Promise<null | number>((resolve) => {
    child.once('error', () => {
      exited = true;
      resolve(1);
    });
    child.once('close', (code) => {
      exited = true;
      resolve(code);
    });
  });

  const plain = (): string => stripVTControlCharacters(stdout);
  let cursor = 0;

  const waitForPrompt = async (marker: string): Promise<void> => {
    const startedAt = Date.now();

    for (;;) {
      const current = plain();
      const index = current.indexOf(marker, cursor);

      if (index >= 0) {
        cursor = index + marker.length;

        return;
      }

      if (exited) {
        throw new Error(
          `Process exited before prompt "${marker}".\nOutput:\n${current.slice(-2000)}\nStderr:\n${stderr}`,
        );
      }

      if (Date.now() - startedAt > timeoutMs) {
        child.kill('SIGKILL');
        throw new Error(
          `Timed out waiting for prompt "${marker}".\nOutput:\n${current.slice(-2000)}\nStderr:\n${stderr}`,
        );
      }

      await wait(25);
    }
  };

  for (const step of steps) {
    await waitForPrompt(step.expect);

    if (step.send !== undefined) {
      const chunks = typeof step.send === 'string' ? [step.send] : step.send;

      for (const chunk of chunks) {
        child.stdin.write(chunk);
        await wait(60);
      }
    }
  }

  const exitTimer = setTimeout(() => {
    if (!exited) {
      child.kill('SIGKILL');
    }
  }, timeoutMs);

  const exitCode = await exitPromise;

  clearTimeout(exitTimer);

  if (!exited) {
    throw new Error('PTY process did not exit');
  }

  return {
    exitCode,
    output: stdout + stderr,
    plainOutput: plain(),
  };
}
