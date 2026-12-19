import { useCallback, useEffect, useRef, useState } from 'react';
import type { OutputLine, TerminalEntry, TerminalLineKind } from '../types';
import {
  COMMANDS,
  getCompletions,
  parseCommand,
  type CommandContext,
} from '../utils/terminalCommands';
import { IS_TEST, TERMINAL_BOOT_STEP_MS, prefersReducedMotion } from '../utils/motion';

export const BOOT_LINES = [
  '[ OK ] Initializing PURAV.OS',
  '[ OK ] Loading developer profile',
  '[ OK ] Mounting project directory',
  '[ OK ] Establishing visitor access',
  '[ OK ] System ready',
];

const WELCOME_LINES: Array<{ kind: TerminalLineKind; text: string }> = [
  { kind: 'heading', text: "HELLO, I'M PURAV." },
  { kind: 'accent', text: 'A DEVELOPER & EXPLORER.' },
  { kind: 'muted', text: 'Welcome to my digital workspace.' },
  { kind: 'muted', text: '' },
  { kind: 'muted', text: "Type 'help' to see available commands, or 'enter' to open the portfolio." },
];

const API_UNAVAILABLE_LINES: OutputLine[] = [
  { kind: 'warning', text: "⚠ Service unavailable — couldn't reach the PURAV.OS API right now." },
  { kind: 'muted', text: "Local commands still work: help, date, clear, enter. Try again in a moment, or type 'enter' to open the portfolio." },
];

let idCounter = 0;
function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}

function commonPrefix(values: string[]): string {
  if (values.length === 0) {
    return '';
  }
  let prefix = values[0];
  for (const value of values.slice(1)) {
    while (!value.startsWith(prefix)) {
      prefix = prefix.slice(0, -1);
    }
  }
  return prefix;
}

export interface UseTerminalOptions {
  context: CommandContext;
  onEnter: () => void;
}

/**
 * State machine for the PURAV.OS terminal: boot sequence, command execution, command
 * history (↑/↓), Tab autocomplete and typing-animation bookkeeping (which keeps the
 * prompt locked until the previous output has finished rendering).
 */
export function useTerminal({ context, onEnter }: UseTerminalOptions) {
  const [entries, setEntries] = useState<TerminalEntry[]>([]);
  const [bootComplete, setBootComplete] = useState(false);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const [executing, setExecuting] = useState(false);
  const [pendingBlocks, setPendingBlocks] = useState(0);

  const draftRef = useRef('');
  const completedRef = useRef<Set<string>>(new Set());
  const enteredRef = useRef(false);
  const onEnterRef = useRef(onEnter);
  onEnterRef.current = onEnter;

  // -----------------------------------------------------------------------
  // Boot sequence
  // -----------------------------------------------------------------------
  useEffect(() => {
    const animated = !IS_TEST && !prefersReducedMotion();
    let cancelled = false;
    const timers: number[] = [];

    const pushLine = (kind: TerminalLineKind, text: string) => {
      if (cancelled) {
        return;
      }
      setEntries((previous) => [...previous, { type: 'line', id: nextId('boot'), kind, text }]);
    };

    if (!animated) {
      // Reduced motion / tests: show the full boot transcript immediately.
      BOOT_LINES.forEach((line) => pushLine('system', line));
      WELCOME_LINES.forEach((line) => pushLine(line.kind, line.text));
      setBootComplete(true);
      return undefined;
    }

    let delay = 280;
    BOOT_LINES.forEach((line) => {
      timers.push(window.setTimeout(() => pushLine('system', line), delay));
      delay += TERMINAL_BOOT_STEP_MS;
    });
    timers.push(
      window.setTimeout(() => {
        if (cancelled) {
          return;
        }
        WELCOME_LINES.forEach((line) => pushLine(line.kind, line.text));
        setBootComplete(true);
      }, delay + 140),
    );

    return () => {
      cancelled = true;
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  // -----------------------------------------------------------------------
  // Entry helpers
  // -----------------------------------------------------------------------
  const appendInstant = useCallback((lines: OutputLine[]) => {
    setEntries((previous) => [
      ...previous,
      { type: 'block', id: nextId('out'), lines, animated: false },
    ]);
  }, []);

  const appendTyped = useCallback((lines: OutputLine[], animated: boolean) => {
    const id = nextId('out');
    if (animated) {
      setPendingBlocks((count) => count + 1);
    }
    setEntries((previous) => [...previous, { type: 'block', id, lines, animated }]);
  }, []);

  const completeBlock = useCallback((id: string) => {
    if (completedRef.current.has(id)) {
      return;
    }
    completedRef.current.add(id);
    setPendingBlocks((count) => Math.max(0, count - 1));
  }, []);

  // -----------------------------------------------------------------------
  // Command execution
  // -----------------------------------------------------------------------
  const isBusy = executing || pendingBlocks > 0;

  const runCommand = useCallback(
    async (rawInput: string) => {
      if (!bootComplete || enteredRef.current || executing || pendingBlocks > 0) {
        return;
      }
      const raw = rawInput.trim();
      if (!raw) {
        return;
      }

      setInput('');
      setHistory((previous) => [...previous, raw]);
      setHistoryIndex(null);
      draftRef.current = '';
      setEntries((previous) => [
        ...previous,
        { type: 'line', id: nextId('cmd'), kind: 'command', text: `visitor@purav:~$ ${raw}` },
      ]);

      const { name, args } = parseCommand(raw);
      const command = COMMANDS[name];
      if (!command) {
        appendInstant([
          {
            kind: 'error',
            text: `command not found: ${name}. Type 'help' to see available commands.`,
          },
        ]);
        return;
      }

      const animated = !IS_TEST && !prefersReducedMotion();
      try {
        if (command.apiDependent) {
          setExecuting(true);
        }
        const outcome = await command.execute(args, context);
        if (enteredRef.current) {
          return;
        }
        if (outcome.clear) {
          setEntries([]);
          return;
        }
        if (outcome.lines.length > 0) {
          appendTyped(outcome.lines, animated);
        }
        if (outcome.enter) {
          // Lock further input until the terminal is unmounted by the transition.
          enteredRef.current = true;
          onEnterRef.current();
        }
      } catch {
        if (!enteredRef.current) {
          appendInstant(API_UNAVAILABLE_LINES.map((line) => ({ ...line })));
        }
      } finally {
        if (command.apiDependent) {
          setExecuting(false);
        }
      }
    },
    [appendInstant, appendTyped, bootComplete, context, executing, pendingBlocks],
  );

  // -----------------------------------------------------------------------
  // Input handling
  // -----------------------------------------------------------------------
  const changeInput = useCallback(
    (value: string) => {
      if (isBusy || enteredRef.current) {
        return;
      }
      setInput(value);
      if (historyIndex !== null) {
        setHistoryIndex(null);
        draftRef.current = value;
      }
    },
    [historyIndex, isBusy],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (isBusy || enteredRef.current) {
        if (event.key !== 'Tab') {
          return;
        }
        event.preventDefault();
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (history.length === 0) {
          return;
        }
        if (historyIndex === null) {
          draftRef.current = input;
          const index = history.length - 1;
          setHistoryIndex(index);
          setInput(history[index]);
        } else if (historyIndex > 0) {
          const index = historyIndex - 1;
          setHistoryIndex(index);
          setInput(history[index]);
        }
        return;
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (historyIndex === null) {
          return;
        }
        if (historyIndex >= history.length - 1) {
          setHistoryIndex(null);
          setInput(draftRef.current);
        } else {
          const index = historyIndex + 1;
          setHistoryIndex(index);
          setInput(history[index]);
        }
        return;
      }

      if (event.key === 'Tab') {
        event.preventDefault();
        const firstSpace = input.indexOf(' ');
        const hasArguments = firstSpace !== -1;
        const prefix = (hasArguments ? input.slice(0, firstSpace) : input).trim().toLowerCase();
        if (!prefix) {
          return;
        }
        const matches = getCompletions(prefix);
        if (matches.length === 1) {
          setInput(`${matches[0]} `);
          setHistoryIndex(null);
        } else if (matches.length > 1) {
          const shared = commonPrefix(matches);
          if (shared.length > prefix.length) {
            setInput(hasArguments ? `${shared}${input.slice(firstSpace)}` : shared);
          }
          appendInstant([{ kind: 'muted', text: matches.join('   ') }]);
        }
      }
    },
    [appendInstant, history, historyIndex, input, isBusy],
  );

  const submit = useCallback(() => {
    void runCommand(input);
  }, [input, runCommand]);

  return {
    entries,
    bootComplete,
    input,
    history,
    isBusy,
    changeInput,
    handleKeyDown,
    submit,
    runCommand,
    completeBlock,
  };
}
