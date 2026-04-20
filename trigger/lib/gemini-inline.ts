// ---------------------------------------------------------------------
// <copyright file="gemini-inline.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { GoogleGenerativeAI } from "@google/generative-ai";
import { logger } from "@trigger.dev/sdk";
import { withTimeout } from "./with-timeout";

export type GeminiInlinePayload = Readonly<{
  systemPrompt?: string;
  textParts: string[];
  images: ReadonlyArray<Readonly<{ mimeType: string; base64: string }>>;
}>;

/** Thrown when Gemini returns 429 / quota exhaustion so callers can set `code: GEMINI_QUOTA`. */
export class GeminiQuotaError extends Error {
  readonly code = "GEMINI_QUOTA" as const;
  constructor(message: string) {
    super(message);
    this.name = "GeminiQuotaError";
  }
}

/** Default: Gemini 2.5 Flash Lite (typical free-tier / quota row in AI Studio). Override with GEMINI_MODEL. */
const DEFAULT_MODEL = "gemini-2.5-flash-lite";
const GENERATE_TIMEOUT_MS = 90_000;
const MAX_ATTEMPTS = 3;

/** Throws if the key is missing — call before running LLM nodes in orchestrate. */
export function requireGeminiApiKey(): string {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey || apiKey.trim().length === 0) {
    throw new Error(
      "GEMINI_API_KEY is not set. Configure it in Trigger.dev project environment variables.",
    );
  }
  return apiKey;
}

function buildModel(apiKey: string, systemPrompt: string | undefined) {
  const genai = new GoogleGenerativeAI(apiKey);
  const modelName = process.env["GEMINI_MODEL"]?.trim() || DEFAULT_MODEL;
  return genai.getGenerativeModel({
    model: modelName,
    ...(systemPrompt ? { systemInstruction: systemPrompt } : {}),
  });
}

function extractText(result: { response: { text: () => string; candidates?: unknown } }): string {
  try {
    const t = result.response.text();
    if (t.trim().length > 0) return t;
  } catch {
    // response.text() throws when candidates are blocked or empty
  }
  const candidates = result.response.candidates as unknown;
  const first =
    Array.isArray(candidates) && candidates.length > 0 ? candidates[0] : undefined;
  const partsUnknown =
    first && typeof first === "object" && first !== null && "content" in first
      ? (first as { content?: { parts?: unknown } }).content?.parts
      : undefined;
  const parts = Array.isArray(partsUnknown) ? partsUnknown : undefined;
  if (!parts) {
    throw new Error("Gemini returned no text candidates (blocked or empty response).");
  }
  const chunks: string[] = [];
  for (const p of parts) {
    if (p && typeof p === "object" && "text" in p && typeof (p as { text?: unknown }).text === "string") {
      chunks.push((p as { text: string }).text);
    }
  }
  const joined = chunks.join("").trim();
  if (joined.length === 0) {
    throw new Error("Gemini returned empty text after parsing candidates.");
  }
  return joined;
}

function isQuotaOrRateLimit(message: string): boolean {
  const m = message.toLowerCase();
  return (
    m.includes("429") ||
    m.includes("quota") ||
    m.includes("resource exhausted") ||
    m.includes("too many requests")
  );
}

/**
 * Calls Gemini in-process (no nested Trigger.dev run). Uses timeout per attempt and limited retries.
 */
export async function generateGeminiLlmOutput(payload: GeminiInlinePayload): Promise<{ text: string }> {
  const apiKey = requireGeminiApiKey();
  const model = buildModel(apiKey, payload.systemPrompt);

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

  for (const t of payload.textParts) {
    if (t.trim().length > 0) {
      parts.push({ text: t });
    }
  }

  for (const img of payload.images) {
    parts.push({
      inlineData: { mimeType: img.mimeType, data: img.base64 },
    });
  }

  if (parts.length === 0) {
    parts.push({ text: "No inputs were provided. Reply with a short acknowledgement." });
  }

  logger.info("Gemini inline: starting", {
    textPartCount: payload.textParts.length,
    imageCount: payload.images.length,
    hasSystemPrompt: Boolean(payload.systemPrompt?.trim()),
  });

  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const result = await withTimeout(
        model.generateContent({
          contents: [{ role: "user", parts }],
        }),
        GENERATE_TIMEOUT_MS,
        `Gemini generateContent (attempt ${attempt}/${MAX_ATTEMPTS})`,
      );

      const text = extractText(result);
      logger.info("Gemini inline: success", {
        attempt,
        outputChars: text.length,
      });
      return { text };
    } catch (err) {
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      logger.warn("Gemini inline: attempt failed", { attempt, message });
      if (attempt === MAX_ATTEMPTS) break;
      const backoffMs = isQuotaOrRateLimit(message)
        ? Math.min(32_000, 2000 * 2 ** attempt)
        : 400 * attempt;
      await new Promise((r) => setTimeout(r, backoffMs));
    }
  }

  if (lastError instanceof Error) {
    if (isQuotaOrRateLimit(lastError.message)) {
      throw new GeminiQuotaError(
        "Gemini API quota or rate limit was exceeded after retries. Check billing and limits at https://ai.google.dev/gemini-api/docs/rate-limits — original: " +
          lastError.message.slice(0, 800),
      );
    }
    throw lastError;
  }
  throw new Error("Gemini generation failed");
}
