import {
  __name,
  init_esm
} from "./chunk-GOSPV2DU.mjs";

// trigger/lib/with-timeout.ts
init_esm();
async function withTimeout(promise, ms, label = "Operation") {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`${label} timed out after ${ms}ms`));
        }, ms);
      })
    ]);
  } finally {
    if (timer !== void 0) clearTimeout(timer);
  }
}
__name(withTimeout, "withTimeout");

export {
  withTimeout
};
//# sourceMappingURL=chunk-RBCJG63E.mjs.map
