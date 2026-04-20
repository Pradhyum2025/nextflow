import {
  withTimeout
} from "./chunk-RBCJG63E.mjs";
import {
  __name,
  init_esm
} from "./chunk-GOSPV2DU.mjs";

// trigger/lib/execution/url-probe.ts
init_esm();
var DEFAULT_PROBE_MS = 15e3;
async function probeHttpUrl(url, label, ms = DEFAULT_PROBE_MS) {
  let res = await withTimeout(
    fetch(url, { method: "HEAD", redirect: "follow" }),
    ms,
    `${label} HEAD`
  );
  if (res.status === 405 || res.status === 501) {
    res = await withTimeout(
      fetch(url, {
        method: "GET",
        redirect: "follow",
        headers: { Range: "bytes=0-0" }
      }),
      ms,
      `${label} GET`
    );
  }
  if (!res.ok) {
    throw new Error(`${label} URL not reachable (HTTP ${res.status}).`);
  }
}
__name(probeHttpUrl, "probeHttpUrl");

export {
  probeHttpUrl
};
//# sourceMappingURL=chunk-GZYDAGVL.mjs.map
