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
  exitTimeoutMs?: number;
  inputIdleMs?: number;
  inputSettleTimeoutMs?: number;
  promptTimeoutMs?: number;
  runtime?: RuntimeKind;
  steps: readonly PtyStep[];
  timeoutMs?: number;
}

export interface PtyResult {
  exitCode: null | number;
  output: string;
  plainOutput: string;
}

const EXIT_MARKER = '__CREATE_JS_PKG_PTY_EXIT__';
const EXIT_PATTERN = /__CREATE_JS_PKG_PTY_EXIT__(\d+)/g;
const PROMPT_POLL_MS = 5;
const DEFAULT_TIMEOUT_MS = 20_000;

function quoteShell(value: string): string {
  return `'${value.replaceAll("'", `'\\''`)}'`;
}

const PYTHON_PTY_DRIVER = `
import errno, fcntl, os, pty, select, struct, sys, termios

argv = sys.argv[1:]
master, slave = pty.openpty()
fcntl.ioctl(slave, termios.TIOCSWINSZ, struct.pack('HHHH', 50, 140, 0, 0))
pid = os.fork()
if pid == 0:
    os.close(master)
    os.setsid()
    fcntl.ioctl(slave, termios.TIOCSCTTY, 0)
    os.dup2(slave, 0)
    os.dup2(slave, 1)
    os.dup2(slave, 2)
    if slave > 2:
        os.close(slave)
    os.execvp(argv[0], argv)
os.close(slave)
stdin_open = True
while True:
    watch = [master] + ([0] if stdin_open else [])
    try:
        ready, _, _ = select.select(watch, [], [])
    except InterruptedError:
        continue
    if master in ready:
        try:
            data = os.read(master, 65536)
        except OSError as error:
            if error.errno != errno.EIO:
                raise
            data = b''
        if not data:
            break
        os.write(1, data)
    if stdin_open and 0 in ready:
        data = os.read(0, 65536)
        if not data:
            stdin_open = False
        else:
            try:
                os.write(master, data)
            except OSError:
                pass
_, status = os.waitpid(pid, 0)
if os.WIFEXITED(status):
    sys.exit(os.WEXITSTATUS(status))
if os.WIFSIGNALED(status):
    sys.exit(128 + os.WTERMSIG(status))
sys.exit(1)
`.trim();

/**
 * BSD `script` on macOS fails with `tcgetattr/ioctl: Operation not supported on
 * socket` when its stdin is not a terminal (Node spawns pipes as socketpairs
 * there), so macOS uses a minimal Python `pty` bridge instead.
 */
function ptyInvocation(shellCommand: string): { args: string[]; command: string } {
  if (process.platform === 'darwin') {
    return {
      args: ['-I', '-c', PYTHON_PTY_DRIVER, '/bin/sh', '-c', shellCommand],
      command: 'python3',
    };
  }

  return {
    args: ['-qec', shellCommand, '/dev/null'],
    command: 'script',
  };
}

function parseExitCode(output: string): null | number {
  let match: null | RegExpExecArray;
  let exitCode: null | number = null;

  EXIT_PATTERN.lastIndex = 0;

  while ((match = EXIT_PATTERN.exec(output)) !== null) {
    exitCode = Number(match[1]);
  }

  return exitCode;
}

function wait(delayMs: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, delayMs);
  });
}

/**
 * Runs the built CLI under a pseudo-terminal and replies to prompts in order.
 *
 * On Linux the POSIX `script` utility allocates the terminal; on macOS a small
 * Python `pty` bridge does (see {@link ptyInvocation}). Its window is sized
 * first so wrapped prompt text stays searchable after stripping ANSI codes.
 * Input chunks are separated by waiting for terminal output to settle instead
 * of fixed inter-key delays, and a shell sentinel captures the child exit code
 * consistently across platforms.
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
  exitTimeoutMs,
  inputIdleMs = 25,
  inputSettleTimeoutMs = 1_000,
  promptTimeoutMs,
  runtime = 'bun',
  steps,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: PtyOptions): Promise<PtyResult> {
  if (process.platform === 'win32') {
    throw new Error('Interactive PTY tests require a POSIX terminal');
  }

  const invocation = buildCliInvocation(runtime, args);
  const quotedCommand = [invocation.command, ...invocation.args].map(quoteShell).join(' ');
  const shellCommand = [
    'stty cols 140 rows 50',
    quotedCommand,
    'status=$?',
    `printf '\\n${EXIT_MARKER}%s\\n' "$status"`,
    'exit "$status"',
  ].join('; ');
  const launch = ptyInvocation(shellCommand);
  const child = spawn(launch.command, launch.args, {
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
  const promptLimit = promptTimeoutMs ?? timeoutMs;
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

      if (Date.now() - startedAt > promptLimit) {
        child.kill('SIGKILL');
        throw new Error(
          `Timed out waiting for prompt "${marker}".\nOutput:\n${current.slice(-2000)}\nStderr:\n${stderr}`,
        );
      }

      await wait(PROMPT_POLL_MS);
    }
  };

  const waitForOutputIdle = async (startedLength: number): Promise<void> => {
    const startedAt = Date.now();
    let lastLength = startedLength;
    let lastChangeAt: null | number = null;

    for (;;) {
      if (exited) {
        return;
      }

      if (stdout.length !== lastLength) {
        lastLength = stdout.length;
        lastChangeAt = Date.now();
      }

      if (lastChangeAt !== null && Date.now() - lastChangeAt >= inputIdleMs) {
        return;
      }

      if (Date.now() - startedAt >= inputSettleTimeoutMs) {
        return;
      }

      await wait(PROMPT_POLL_MS);
    }
  };

  for (const step of steps) {
    await waitForPrompt(step.expect);

    if (step.send !== undefined) {
      const chunks = typeof step.send === 'string' ? [step.send] : step.send;

      for (const [index, chunk] of chunks.entries()) {
        const beforeLength = stdout.length;

        child.stdin.write(chunk);

        if (index < chunks.length - 1) {
          await waitForOutputIdle(beforeLength);
        }
      }
    }
  }

  let timedOut = false;
  const exitTimer = setTimeout(() => {
    if (!exited) {
      timedOut = true;
      child.kill('SIGKILL');
    }
  }, exitTimeoutMs ?? timeoutMs);

  const scriptExitCode = await exitPromise;

  clearTimeout(exitTimer);

  if (timedOut) {
    throw new Error(`PTY process did not exit in time.\nOutput:\n${plain().slice(-2000)}`);
  }

  const output = stdout + stderr;
  const exitCode = parseExitCode(plain()) ?? parseExitCode(stderr) ?? scriptExitCode;

  return {
    exitCode,
    output,
    plainOutput: plain(),
  };
}
