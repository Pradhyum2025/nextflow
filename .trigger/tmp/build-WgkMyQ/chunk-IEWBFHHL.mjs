import {
  validateNodeDataBeforeRun
} from "./chunk-W524TVDQ.mjs";
import {
  getFallbackTextFromSourceNodes,
  getSourceResult
} from "./chunk-UPJMLJVD.mjs";
import {
  GeminiQuotaError,
  generateGeminiLlmOutput
} from "./chunk-NIT4DGG4.mjs";
import {
  withTimeout
} from "./chunk-RBCJG63E.mjs";
import {
  logger,
  tasks
} from "./chunk-IGEAOQVU.mjs";
import {
  __name,
  init_esm
} from "./chunk-GOSPV2DU.mjs";

// trigger/lib/execution/node-handlers.ts
init_esm();
function successResult(nodeId, data) {
  return {
    ok: true,
    output: {
      success: true,
      nodeId,
      data,
      ...data
    },
    nodeResult: {
      success: true,
      nodeId,
      data
    }
  };
}
__name(successResult, "successResult");
function failureResult(nodeId, error, code) {
  return {
    ok: false,
    error,
    code,
    nodeResult: {
      success: false,
      nodeId,
      error,
      ...code ? { code } : {}
    }
  };
}
__name(failureResult, "failureResult");
function resolveImageUrl(result) {
  if (!result) return null;
  if (result.imageUrl) return result.imageUrl;
  if (result.imageBase64 && result.mimeType) {
    return `data:${result.mimeType};base64,${result.imageBase64}`;
  }
  return null;
}
__name(resolveImageUrl, "resolveImageUrl");
function taskErrorMessage(err) {
  if (err && typeof err === "object" && "message" in err) {
    return String(err.message);
  }
  return "Child task failed";
}
__name(taskErrorMessage, "taskErrorMessage");
async function executeWorkflowNode(ctx, nodeId) {
  const node = ctx.nodes.find((n) => n.id === nodeId);
  if (!node) {
    return failureResult(nodeId, `Node ${nodeId} is missing from the execution graph snapshot.`, "NODE_NOT_FOUND");
  }
  const data = node.data;
  const kind = data.nodeKind;
  logger.info("execution:node-start", {
    executionId: ctx.executionId,
    workflowId: ctx.workflowId,
    nodeId,
    kind
  });
  const validation = await validateNodeDataBeforeRun(data);
  if (!validation.ok) {
    logger.warn("execution:node-validation", {
      executionId: ctx.executionId,
      nodeId,
      kind,
      code: validation.code
    });
    return failureResult(nodeId, validation.error, validation.code);
  }
  try {
    if (kind === "text") {
      const d = data;
      logger.info("execution:node-success", {
        executionId: ctx.executionId,
        nodeId,
        kind,
        textChars: d.text.length
      });
      return successResult(nodeId, { text: d.text });
    }
    if (kind === "uploadImage") {
      const d = data;
      logger.info("execution:node-success", { executionId: ctx.executionId, nodeId, kind });
      return successResult(nodeId, { imageUrl: d.imageUrl });
    }
    if (kind === "uploadVideo") {
      const d = data;
      logger.info("execution:node-success", { executionId: ctx.executionId, nodeId, kind });
      return successResult(nodeId, { videoUrl: d.videoUrl });
    }
    if (kind === "cropImage") {
      const d = data;
      const upstream = getSourceResult(ctx.graph.edges, nodeId, "in-image", ctx.getResultsMap());
      const imageUrl = resolveImageUrl(upstream);
      if (!imageUrl) {
        return failureResult(nodeId, "Crop image node is missing an upstream image.", "UPSTREAM_MISSING");
      }
      const crop = await withTimeout(
        tasks.triggerAndWait("crop-image", {
          imageUrl,
          x: d.x,
          y: d.y,
          width: d.width,
          height: d.height
        }),
        ctx.childTaskBudgetMs,
        "crop-image triggerAndWait"
      );
      if (!crop.ok) {
        return failureResult(nodeId, taskErrorMessage(crop.error), "CROP_TASK");
      }
      const output = {
        imageBase64: crop.output.imageBase64,
        mimeType: crop.output.mimeType
      };
      logger.info("execution:node-success", { executionId: ctx.executionId, nodeId, kind });
      return successResult(nodeId, output);
    }
    if (kind === "extractFrame") {
      const d = data;
      const upstream = getSourceResult(ctx.graph.edges, nodeId, "in-video", ctx.getResultsMap());
      const videoUrl = upstream?.videoUrl;
      if (!videoUrl) {
        return failureResult(nodeId, "Extract frame node is missing an upstream video.", "UPSTREAM_MISSING");
      }
      const ext = await withTimeout(
        tasks.triggerAndWait("extract-frame", {
          videoUrl,
          timeSec: d.timeSec
        }),
        ctx.childTaskBudgetMs,
        "extract-frame triggerAndWait"
      );
      if (!ext.ok) {
        return failureResult(nodeId, taskErrorMessage(ext.error), "EXTRACT_TASK");
      }
      const output = {
        imageBase64: ext.output.imageBase64,
        mimeType: ext.output.mimeType
      };
      logger.info("execution:node-success", { executionId: ctx.executionId, nodeId, kind });
      return successResult(nodeId, output);
    }
    if (kind === "llm") {
      const d = data;
      const textParts = [];
      const images = [];
      const tIn = getSourceResult(ctx.graph.edges, nodeId, "in-text", ctx.getResultsMap());
      if (tIn?.text) textParts.push(tIn.text);
      if (textParts.length === 0) {
        const fallback = getFallbackTextFromSourceNodes(ctx.nodes, ctx.graph.edges, nodeId);
        if (fallback) textParts.push(fallback);
      }
      const imgIn = getSourceResult(ctx.graph.edges, nodeId, "in-image", ctx.getResultsMap());
      const imgUrl = resolveImageUrl(imgIn);
      if (imgUrl) {
        const imgFetch = await withTimeout(fetch(imgUrl), 6e4, "LLM upstream image fetch");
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
          "LLM_NO_INPUT"
        );
      }
      try {
        const out = await generateGeminiLlmOutput({
          systemPrompt: d.systemPrompt,
          textParts,
          images
        });
        logger.info("execution:node-success", {
          executionId: ctx.executionId,
          nodeId,
          kind,
          outputChars: out.text.length
        });
        return successResult(nodeId, { text: out.text });
      } catch (geminiErr) {
        if (geminiErr instanceof GeminiQuotaError) {
          logger.warn("execution:gemini-quota", {
            executionId: ctx.executionId,
            nodeId
          });
          return failureResult(nodeId, geminiErr.message, geminiErr.code);
        }
        throw geminiErr;
      }
    }
    return failureResult(
      nodeId,
      `Unsupported node kind: ${String(data.nodeKind)}`,
      "UNSUPPORTED"
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("execution:node-failure", {
      executionId: ctx.executionId,
      nodeId,
      kind,
      message
    });
    return failureResult(nodeId, message, "RUNTIME");
  }
}
__name(executeWorkflowNode, "executeWorkflowNode");

export {
  executeWorkflowNode
};
//# sourceMappingURL=chunk-IEWBFHHL.mjs.map
