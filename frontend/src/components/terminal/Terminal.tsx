import { useCallback, useEffect, useMemo, useRef } from 'react';
import { CornerDownLeft, FastForward, TerminalSquare } from 'lucide-react';
import { publicApiDirect } from '../../services/publicService';
import { createTerminalContext, type CommandContext } from '../../utils/terminalCommands';
import { useTerminal } from '../../hooks/useTerminal';
import { cn } from '../../utils/cn';
import TypedBlock from './TypedBlock';
import { LINE_CLASS } from './lineStyles';

interface TerminalProps {
  /** Called when the visitor runs the `enter` command. */
  onEnter: () => void;
  /** Called by the Skip Intro button to bypass the glitch transition. */
  onSkip: () => void;
  /** Optional context override (used by tests). */
  context?: CommandContext;
}

/**
 * Full-screen simulated terminal — the signature entry experience of PURAV.OS.
 * This is a visitor experience, not an authentication system.
 */
export default function Terminal({ onEnter, onSkip, context }: TerminalProps) {
  const defaultContext = useMemo(() => createTerminalContext(publicApiDirect), []);
  const terminalContext = context ?? defaultContext;

  const {
    entries,
    bootComplete,
    input,
    history,
    isBusy,
    changeInput,
    handleKeyDown,
    submit,
    completeBlock,
  } = useTerminal({ context: terminalContext, onEnter });

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Keep the newest output in view.
  useEffect(() => {
    const node = scrollRef.current;
    if (node) {
      node.scrollTop = node.scrollHeight;
    }
  }, [entries, isBusy, bootComplete]);

  // Move keyboard focus to the prompt once the boot sequence finishes.
  useEffect(() => {
    if (bootComplete) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [bootComplete]);

  const focusInput = useCallback(() => {
    if (bootComplete && window.getSelection()?.toString() === '') {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [bootComplete]);

  return (
    <section
      className="terminal-root"
      aria-label="PURAV.OS interactive terminal"
      data-testid="terminal"
      onClick={focusInput}
    >
      <div className="terminal-noise" aria-hidden="true" />

      <div className="terminal-frame">
        <header className="terminal-header">
          <div className="flex items-center gap-2 sm:gap-3">
            <TerminalSquare className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
            <span className="terminal-title">
              PURAV.OS <span className="text-sky-300/60">v1.0</span>
            </span>
          </div>
          <div className="terminal-status" aria-label="System status: online">
            <span className="terminal-status-dot" aria-hidden="true" />
            <span className="hidden sm:inline">SYSTEM STATUS:&nbsp;</span>ONLINE
          </div>
        </header>

        <div
          ref={scrollRef}
          className="terminal-output"
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          aria-label="Terminal output"
          tabIndex={0}
        >
          <div className="space-y-0.5 sm:space-y-1">
            {entries.map((entry) =>
              entry.type === 'line' ? (
                <div
                  key={entry.id}
                  data-testid="terminal-line"
                  className={cn('whitespace-pre-wrap break-words leading-relaxed', LINE_CLASS[entry.kind])}
                >
                  {entry.text || '\u00A0'}
                </div>
              ) : (
                <TypedBlock
                  key={entry.id}
                  lines={entry.lines}
                  animated={entry.animated}
                  onComplete={() => completeBlock(entry.id)}
                />
              ),
            )}
          </div>

          {bootComplete ? (
            <form
              className="terminal-prompt-row mt-1"
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
            >
              <label htmlFor="terminal-input" className="terminal-prompt">
                visitor@purav:~$
              </label>
              <div className="terminal-input-wrap">
                <input
                  id="terminal-input"
                  ref={inputRef}
                  data-testid="terminal-input"
                  className="terminal-input"
                  type="text"
                  value={input}
                  onChange={(event) => changeInput(event.target.value)}
                  onKeyDown={handleKeyDown}
                  readOnly={isBusy}
                  aria-disabled={isBusy}
                  aria-describedby="terminal-hint"
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="send"
                  inputMode="text"
                  placeholder={isBusy ? '' : 'type a command…'}
                />
                <span
                  className={cn('terminal-cursor', isBusy && 'opacity-0')}
                  style={{ left: `${input.length}ch` }}
                  aria-hidden="true"
                />
              </div>
            </form>
          ) : (
            <p className="mt-2 text-sky-300/50" aria-hidden="true">
              booting<span className="animate-pulse">_</span>
            </p>
          )}
        </div>

        <footer className="terminal-footer">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button type="button" className="terminal-btn terminal-btn-primary" onClick={onSkip}>
              <FastForward className="h-4 w-4" aria-hidden="true" />
              Skip Intro
            </button>
            <button type="button" className="terminal-btn" onClick={onEnter}>
              <CornerDownLeft className="h-4 w-4" aria-hidden="true" />
              Enter Portfolio
            </button>
          </div>
          <p id="terminal-hint" className="terminal-hint">
            <span className="hidden sm:inline">Try </span>
            <span className="text-sky-300/85">help</span>
            <span className="hidden sm:inline"> · ↑/↓ history · Tab autocomplete · </span>
            <span className="sm:hidden"> · </span>
            <span className="text-sky-300/85">enter</span>
            <span className="hidden sm:inline"> opens the portfolio</span>
          </p>
        </footer>
      </div>

      {/* Expose history length for assistive tech debugging/tests without cluttering the UI. */}
      <span className="sr-only" data-testid="terminal-history-count">
        {history.length}
      </span>
      <span className="sr-only" data-testid="terminal-busy">
        {isBusy ? 'busy' : 'ready'}
      </span>
    </section>
  );
}
