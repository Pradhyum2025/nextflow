// ---------------------------------------------------------------------
// <copyright file="node-handlers.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { logger, tasks } from "@trigger.dev/sdk";
import type {
  CropImageNodeData,
  ExtractFrameNodeData,
  FlowNodeData,
  FlowRfNode,
  LlmNodeData,
  TextNodeData,
  UploadImageNodeData,
  UploadVideoNodeData,
} from "@/features/workflows/types/flow-node-data";
import { getFallbackTextFromSourceNodes, getSourceResult } from "../graph-resolve";
import { generateGeminiLlmOutput, GeminiQuotaError } from "../gemini-inline";
import { withTimeout } from "../with-timeout";
import type { cropImageTask } from "../../crop-image";
import type { extractFrameTask } from "../../extract-frame";
import { validateNodeDataBeforeRun } from "./node-validators";
import type { HandlerOutcome, NodeExecutionContext, StoredNodeResult } from "./types";

function successResult(nodeId: string, data: Record<string, unknown>): HandlerOutcome {
  return {
    ok: true,
    output: {
      success: true,
      nodeId,
      data,
      ...data,
    },
    nodeResult: {
      success: true,
      nodeId,
      data,
    },
  };
}

function failureResult(nodeId: string, error: string, code: string): HandlerOutcome {
  return {
    ok: false,
    error,
    code,
    nodeResult: {
      success: false,
      nodeId,
      error,
      ...(code ? { code } : {}),
    },
  };
}

function resolveImageUrl(result: StoredNodeResult | undefined): string | null {
  if (!result) return null;
  if (result.imageUrl) return result.imageUrl;
  if (result.imageBase64 && result.mimeType) {
    return `data:${result.mimeType};base64,${result.imageBase64}`;
  }
  return null;
}

function taskErrorMessage(err: unknown): string {
  if (err && typeof err === "object" && "message" in err) {
    return String((err as { message?: string }).message);
  }
  return "Child task failed";
}

/**
 * Executes a single workflow node: validation, dependencies, and side effects.
 * Does not write to the results map — caller persists `HandlerOutcome`.
 */
export async function executeWorkflowNode(
  ctx: NodeExecutionContext,
  nodeId: string,
): Promise<HandlerOutcome> {
  const node: FlowRfNode | undefined = ctx.nodes.find((n) => n.id === nodeId);
  if (!node) {
    return failureResult(nodeId, `Node ${nodeId} is missing from the execution graph snapshot.`, "NODE_NOT_FOUND");
  }

  const data = node.data as FlowNodeData;
  const kind = data.nodeKind;

  logger.info("execution:node-start", {
    executionId: ctx.executionId,
    workflowId: ctx.workflowId,
    nodeId,
    kind,
  });

  const validation = await validateNodeDataBeforeRun(data);
  if (!validation.ok) {
    logger.warn("execution:node-validation", {
      executionId: ctx.executionId,
      nodeId,
      kind,
      code: validation.code,
    });
    return failureResult(nodeId, validation.error, validation.code);
  }

  try {
    if (kind === "text") {
      const d = data as TextNodeData;
      logger.info("execution:node-success", {
        executionId: ctx.executionId,
        nodeId,
        kind,
        textChars: d.text.length,
      });
      return successResult(nodeId, { text: d.text });
    }

    if (kind === "uploadImage") {
      const d = data as UploadImageNodeData;
      logger.info("execution:node-success", { executionId: ctx.executionId, nodeId, kind });
      return successResult(nodeId, { imageUrl: d.imageUrl });
    }

    if (kind === "uploadVideo") {
      const d = data as UploadVideoNodeData;
      logger.info("execution:node-success", { executionId: ctx.executionId, nodeId, kind });
      return successResult(nodeId, { videoUrl: d.videoUrl });
    }

    if (kind === "cropImage") {
      const d = data as CropImageNodeData;
      const upstream = getSourceResult(ctx.graph.edges, nodeId, "in-image", ctx.getResultsMap());
      const imageUrl = resolveImageUrl(upstream);
      if (!imageUrl) {
        return failureResult(nodeId, "Crop image node is missing an upstream image.", "UPSTREAM_MISSING");
      }
      const crop = await withTimeout(
        tasks.triggerAndWait<typeof cropImageTask>("crop-image", {
          imageUrl,
          x: d.x,
          y: d.y,
          width: d.width,
          height: d.height,
        }),
        ctx.childTaskBudgetMs,
        "crop-image triggerAndWait",
      );
      if (!crop.ok) {
        return failureResult(nodeId, taskErrorMessage(crop.error), "CROP_TASK");
      }
      const output: Record<string, unknown> = {
        imageBase64: crop.output.imageBase64,
        mimeType: crop.output.mimeType,
      };
      logger.info("execution:node-success", { executionId: ctx.executionId, nodeId, kind });
      return successResult(nodeId, output);
    }

    if (kind === "extractFrame") {
      const d = data as ExtractFrameNodeData;
      const upstream = getSourceResult(ctx.graph.edges, nodeId, "in-video", ctx.getResultsMap());
      const videoUrl = upstream?.videoUrl;
      if (!videoUrl) {
        return failureResult(nodeId, "Extract frame node is missing an upstream video.", "UPSTREAM_MISSING");
      }
      const ext = await withTimeout(
        tasks.triggerAndWait<typeof extractFrameTask>("extract-frame", {
          videoUrl,
          timeSec: d.timeSec,
        }),
        ctx.childTaskBudgetMs,
        "extract-frame triggerAndWait",
      );
      if (!ext.ok) {
        return failureResult(nodeId, taskErrorMessage(ext.error), "EXTRACT_TASK");
      }
      const output: Record<string, unknown> = {
        imageBase64: ext.output.imageBase64,
        mimeType: ext.output.mimeType,
      };
      logger.info("execution:node-success", { executionId: ctx.executionId, nodeId, kind });
      return successResult(nodeId, output);
    }

    if (kind === "llm") {
      const d = data as LlmNodeData;
      const textParts: string[] = [];
      const images: Array<{ mimeType: string; base64: string }> = [];

      const tIn = getSourceResult(ctx.graph.edges, nodeId, "in-text", ctx.getResultsMap());
      if (tIn?.text) textParts.push(tIn.text);

      if (textParts.length === 0) {
        const fallback = getFallbackTextFromSourceNodes(ctx.nodes, ctx.graph.edges, nodeId);
        if (fallback) textParts.push(fallback);
      }

      const imgIn = getSourceResult(ctx.graph.edges, nodeId, "in-image", ctx.getResultsMap());
      const imgUrl = resolveImageUrl(imgIn);
      if (imgUrl) {
        const imgFetch = await withTimeout(fetch(imgUrl), 60_000, "LLM upstream image fetch");
        if (!imgFetch.ok) {
          return failureResult(nodeId, `Failed to download LLM image input (${imgFetch.status}).`, "IMAGE_FETCH");
        }
        const buf = Buffer.from(await imgFetch.arrayBuffer());
        const mimeType = imgIn?.mimeType ?? imgFetch.headers.get("content-type") ?? "image/png";
        images.push({ mimeType, base64: buf.toString("base64") });
      }

      const vidIn = getSourceResult(ctx.graph.edges, nodeId, "in-video", ctx.getResultsMap());
      if (vidIn?.videoUrl) {
        textParts.push(`(Video input URL for context: ${vidIn.videoUrl})`);
      }

      if (textParts.length === 0 && images.length === 0) {
        return failureResult(
          nodeId,
          "LLM node has no inputs. Connect a Text node (or upstream image/video) to the LLM handles.",
          "LLM_NO_INPUT",
        );
      }

      try {
        const out = await generateGeminiLlmOutput({
          systemPrompt: d.systemPrompt,
          textParts,
          images,
        });
        logger.info("execution:node-success", {
          executionId: ctx.executionId,
          nodeId,
          kind,
          outputChars: out.text.length,
        });
        return successResult(nodeId, { text: out.text });
      } catch (geminiErr) {
        if (geminiErr instanceof GeminiQuotaError) {
          logger.warn("execution:gemini-quota", {
            executionId: ctx.executionId,
            nodeId,
          });
          return failureResult(nodeId, geminiErr.message, geminiErr.code);
        }
        throw geminiErr;
      }
    }

    return failureResult(
      nodeId,
      `Unsupported node kind: ${String((data as { nodeKind?: string }).nodeKind)}`,
      "UNSUPPORTED",
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("execution:node-failure", {
      executionId: ctx.executionId,
      nodeId,
      kind,
      message,
    });
    return failureResult(nodeId, message, "RUNTIME");
  }
}
