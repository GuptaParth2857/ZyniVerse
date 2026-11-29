"use client";

import { useEffect, useState } from "react";
import { HUMAN_VERIFIED_EVENT } from "@/lib/safe-json";

/**
 * Returns a changing token whenever human verification succeeds. Client widgets
 * that fetched before the gate was cleared can include it in their effect deps
 * so they retry automatically instead of staying stuck on an old 403.
 */
export function useVerifiedRetry(): number {
  const [verifiedAt, setVerifiedAt] = useState(0);

  useEffect(() => {
    const retry = () => setVerifiedAt(Date.now());
    window.addEventListener(HUMAN_VERIFIED_EVENT, retry);
    return () => window.removeEventListener(HUMAN_VERIFIED_EVENT, retry);
  }, []);

  return verifiedAt;
}
