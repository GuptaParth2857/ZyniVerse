"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

function subscribe() {
  return () => {};
}

function getSnapshot() {
  return typeof document === "undefined" ? null : document.body;
}

function getServerSnapshot() {
  return null;
}

/**
 * App Router templates animate `filter`/`transform`. Those styles create a new
 * containing block, so a `position: fixed` modal inside a page renders relative
 * to the animated page wrapper instead of the viewport. Portalling modal
 * overlays to <body> keeps them viewport-fixed without changing page motion.
 */
export default function ModalPortal({ children }: { children: ReactNode }) {
  const container = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return container ? createPortal(children, container) : null;
}
