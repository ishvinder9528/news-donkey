import { ViewTransition } from "react";

/** Animates content in when it replaces a loading state. Pair with Loading. */
export function Reveal({ children }: { children: React.ReactNode }) {
  return <ViewTransition enter="rise" default="none"><div>{children}</div></ViewTransition>;
}

export function Loading({ children }: { children: React.ReactNode }) {
  return <ViewTransition exit="leave" default="none"><div>{children}</div></ViewTransition>;
}
