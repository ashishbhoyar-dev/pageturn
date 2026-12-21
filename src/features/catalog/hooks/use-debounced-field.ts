"use client";

import { useEffect, useEffectEvent, useState } from "react";

interface Options {
  /** The committed value (from the URL). */
  value: string;
  /** Called with the debounced/flushed text. */
  onCommit: (text: string) => void;
  /** Maps raw input to the value that is committed (e.g. trim). */
  normalize?: (text: string) => string;
  delayMs?: number;
}

/**
 * A text field whose committed value lives elsewhere (the URL).
 *  - typing updates local text immediately and commits after `delayMs`
 *  - `flush()` commits right away (Enter)
 *  - an external change to `value` (back/forward, "clear all") replaces the
 *    text, but an echo of our own commit never overwrites newer typing
 */
export function useDebouncedField({
  value,
  onCommit,
  normalize = (text) => text,
  delayMs = 300,
}: Options) {
  const [text, setText] = useState(value);
  const [seenValue, setSeenValue] = useState(value);
  const [committed, setCommitted] = useState(value);

  // Adjust state while rendering when the committed value changes externally.
  if (value !== seenValue) {
    setSeenValue(value);
    if (value !== committed) {
      setText(value);
      setCommitted(value);
    }
  }

  // Effect Events may only be called from effects; `flush` (an event handler)
  // uses the plain `commitNow` instead.
  const commitFromTimer = useEffectEvent((next: string) => {
    setCommitted(next);
    onCommit(next);
  });

  function commitNow(next: string) {
    setCommitted(next);
    onCommit(next);
  }

  useEffect(() => {
    const next = normalize(text);
    if (next === committed) return;
    const timer = setTimeout(() => commitFromTimer(next), delayMs);
    return () => clearTimeout(timer);
    // `normalize` is expected to be a stable, pure function.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, committed, delayMs]);

  function flush() {
    const next = normalize(text);
    if (next !== committed) commitNow(next);
  }

  return { text, setText, flush };
}
