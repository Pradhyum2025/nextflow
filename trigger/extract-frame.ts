// ---------------------------------------------------------------------
// <copyright file="extract-frame.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { logger, task } from "@trigger.dev/sdk";

export type ExtractFramePayload = Readonly<{
  videoUrl: string;
  timeSec: number;
}>;

/**
 * Placeholder frame when FFmpeg is not available in the worker image.
 * Enable Trigger.dev FFmpeg build extension for production frame extraction.
 */
const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

export const extractFrameTask = task({
  id: "extract-frame",
  retry: {
    maxAttempts: 3,
    factor: 2,
    minTimeoutInMs: 500,
    maxTimeoutInMs: 10_000,
    randomize: false,
  },
  run: async (payload: ExtractFramePayload) => {
    logger.warn(
      "extract-frame stub: returning 1×1 PNG. Configure FFmpeg on Trigger for real frames.",
      {
        videoUrl: payload.videoUrl,
        timeSec: payload.timeSec,
      },
    );

    return {
      mimeType: "image/png",
      imageBase64: TINY_PNG_BASE64,
      note: "stub-frame",
    };
  },
});
