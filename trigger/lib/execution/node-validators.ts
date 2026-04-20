// ---------------------------------------------------------------------
// <copyright file="node-validators.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { z } from "zod";
import type {
  CropImageNodeData,
  ExtractFrameNodeData,
  FlowNodeData,
  LlmNodeData,
  TextNodeData,
  UploadImageNodeData,
  UploadVideoNodeData,
} from "@/features/workflows/types/flow-node-data";
import { probeHttpUrl } from "./url-probe";

export type ValidationFailure = Readonly<{ ok: false; error: string; code: string }>;
export type ValidationSuccess = Readonly<{ ok: true }>;
export type ValidationOutcome = ValidationSuccess | ValidationFailure;

const httpUrlSchema = z.string().url("Must be a valid http(s) URL");

const MAX_TEXT_LEN = 500_000;
const MAX_DIM = 8192;

export function validateTextNode(data: TextNodeData): ValidationOutcome {
  const schema = z.object({
    nodeKind: z.literal("text"),
    label: z.string(),
    text: z.string().max(MAX_TEXT_LEN),
  });
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION",
      error: parsed.error.issues.map((i) => i.message).join("; "),
    };
  }
  if (parsed.data.text.trim().length === 0) {
    return {
      ok: false,
      code: "TEXT_EMPTY",
      error: "Text node must contain non-empty text before running the workflow.",
    };
  }
  return { ok: true };
}

export async function validateUploadImageNode(data: UploadImageNodeData): Promise<ValidationOutcome> {
  const schema = z.object({
    nodeKind: z.literal("uploadImage"),
    label: z.string(),
    imageUrl: httpUrlSchema,
  });
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION",
      error: parsed.error.issues.map((i) => i.message).join("; "),
    };
  }
  try {
    await probeHttpUrl(parsed.data.imageUrl, "Image");
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, code: "IMAGE_URL_UNREACHABLE", error: msg };
  }
  return { ok: true };
}

const VIDEO_EXT = /\.(mp4|webm|mov|m4v|ogg)(\?|$)/i;

export async function validateUploadVideoNode(data: UploadVideoNodeData): Promise<ValidationOutcome> {
  const schema = z.object({
    nodeKind: z.literal("uploadVideo"),
    label: z.string(),
    videoUrl: httpUrlSchema,
  });
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION",
      error: parsed.error.issues.map((i) => i.message).join("; "),
    };
  }
  if (!VIDEO_EXT.test(parsed.data.videoUrl)) {
    return {
      ok: false,
      code: "VIDEO_FORMAT",
      error:
        "Video URL should point to a common web format (.mp4, .webm, .mov, .m4v, .ogg). FFmpeg/extract-frame may fail on other types.",
    };
  }
  try {
    await probeHttpUrl(parsed.data.videoUrl, "Video");
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, code: "VIDEO_URL_UNREACHABLE", error: msg };
  }
  return { ok: true };
}

export function validateCropNode(data: CropImageNodeData): ValidationOutcome {
  const schema = z.object({
    nodeKind: z.literal("cropImage"),
    label: z.string(),
    x: z.number().finite().min(0).max(MAX_DIM),
    y: z.number().finite().min(0).max(MAX_DIM),
    width: z.number().finite().min(1).max(MAX_DIM),
    height: z.number().finite().min(1).max(MAX_DIM),
  });
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION",
      error: parsed.error.issues.map((i) => i.message).join("; "),
    };
  }
  return { ok: true };
}

export function validateExtractFrameNode(data: ExtractFrameNodeData): ValidationOutcome {
  const schema = z.object({
    nodeKind: z.literal("extractFrame"),
    label: z.string(),
    timeSec: z.number().finite().min(0).max(86_400),
  });
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION",
      error: parsed.error.issues.map((i) => i.message).join("; "),
    };
  }
  return { ok: true };
}

export function validateLlmNode(data: LlmNodeData): ValidationOutcome {
  const schema = z.object({
    nodeKind: z.literal("llm"),
    label: z.string(),
    systemPrompt: z.string().max(100_000),
  });
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION",
      error: parsed.error.issues.map((i) => i.message).join("; "),
    };
  }
  return { ok: true };
}

export async function validateNodeDataBeforeRun(data: FlowNodeData): Promise<ValidationOutcome> {
  switch (data.nodeKind) {
    case "text":
      return validateTextNode(data);
    case "uploadImage":
      return await validateUploadImageNode(data);
    case "uploadVideo":
      return await validateUploadVideoNode(data);
    case "cropImage":
      return validateCropNode(data);
    case "extractFrame":
      return validateExtractFrameNode(data);
    case "llm":
      return validateLlmNode(data);
    default:
      return {
        ok: false,
        code: "UNKNOWN_NODE",
        error: `Unknown node kind: ${String((data as { nodeKind?: string }).nodeKind)}`,
      };
  }
}
