import {
  logger,
  task
} from "./chunk-IGEAOQVU.mjs";
import "./chunk-Q63KMMEI.mjs";
import {
  __name,
  init_esm
} from "./chunk-GOSPV2DU.mjs";

// trigger/extract-frame.ts
init_esm();
var TINY_PNG_BASE64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
var extractFrameTask = task({
  id: "extract-frame",
  retry: {
    maxAttempts: 3,
    factor: 2,
    minTimeoutInMs: 500,
    maxTimeoutInMs: 1e4,
    randomize: false
  },
  run: /* @__PURE__ */ __name(async (payload) => {
    logger.warn(
      "extract-frame stub: returning 1×1 PNG. Configure FFmpeg on Trigger for real frames.",
      {
        videoUrl: payload.videoUrl,
        timeSec: payload.timeSec
      }
    );
    return {
      mimeType: "image/png",
      imageBase64: TINY_PNG_BASE64,
      note: "stub-frame"
    };
  }, "run")
});
export {
  extractFrameTask
};
//# sourceMappingURL=extract-frame.mjs.map
