// ---------------------------------------------------------------------
// <copyright file="url-probe.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { withTimeout } from "../with-timeout";

const DEFAULT_PROBE_MS = 15_000;

/**
 * Verifies URL is reachable (HEAD, then GET range fallback). Does not download full body.
 */
export async function probeHttpUrl(
  url: string,
  label: string,
  ms: number = DEFAULT_PROBE_MS,
): Promise<void> {
  let res = await withTimeout(
    fetch(url, { method: "HEAD", redirect: "follow" }),
    ms,
    `${label} HEAD`,
  );

  if (res.status === 405 || res.status === 501) {
    res = await withTimeout(
      fetch(url, {
        method: "GET",
        redirect: "follow",
        headers: { Range: "bytes=0-0" },
      }),
      ms,
      `${label} GET`,
    );
  }

  if (!res.ok) {
    throw new Error(`${label} URL not reachable (HTTP ${res.status}).`);
  }
}
