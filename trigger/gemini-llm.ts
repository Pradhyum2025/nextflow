// ---------------------------------------------------------------------
// <copyright file="gemini-llm.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { task } from "@trigger.dev/sdk";
import { generateGeminiLlmOutput, type GeminiInlinePayload } from "./lib/gemini-inline";

export type GeminiLlmPayload = GeminiInlinePayload;

/** Standalone task (optional); orchestrate-workflow calls Gemini inline to avoid nested-run TTL issues. */
export const geminiLlmTask = task({
  id: "gemini-llm",
  maxDuration: 120,
  run: async (payload: GeminiLlmPayload) => {
    return generateGeminiLlmOutput(payload);
  },
});
