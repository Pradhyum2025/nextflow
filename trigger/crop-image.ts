// ---------------------------------------------------------------------
// <copyright file="crop-image.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { logger, task } from "@trigger.dev/sdk";
import sharp from "sharp";

export type CropImagePayload = Readonly<{
  imageUrl: string;
  x: number;
  y: number;
  width: number;
  height: number;
}>;

export const cropImageTask = task({
  id: "crop-image",
  retry: {
    maxAttempts: 3,
    factor: 2,
    minTimeoutInMs: 500,
    maxTimeoutInMs: 10_000,
    randomize: false,
  },
  run: async (payload: CropImagePayload) => {
    const res = await fetch(payload.imageUrl);
    if (!res.ok) {
      throw new Error(`Failed to download image (${res.status})`);
    }
    const buffer = Buffer.from(await res.arrayBuffer());

    const meta = await sharp(buffer).metadata();
    const imgWidth = meta.width ?? 0;
    const imgHeight = meta.height ?? 0;
    const safeLeft = Math.max(0, Math.floor(payload.x));
    const safeTop = Math.max(0, Math.floor(payload.y));
    const safeWidth = Math.max(
      1,
      Math.min(Math.floor(payload.width), Math.max(1, imgWidth - safeLeft)),
    );
    const safeHeight = Math.max(
      1,
      Math.min(Math.floor(payload.height), Math.max(1, imgHeight - safeTop)),
    );

    logger.info("Cropping image", { safeLeft, safeTop, safeWidth, safeHeight });

    const out = await sharp(buffer)
      .extract({ left: safeLeft, top: safeTop, width: safeWidth, height: safeHeight })
      .png()
      .toBuffer();

    return {
      mimeType: "image/png",
      imageBase64: out.toString("base64"),
    };
  },
});
