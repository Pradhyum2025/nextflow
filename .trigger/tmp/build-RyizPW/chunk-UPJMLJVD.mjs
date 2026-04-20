import {
  __name,
  init_esm
} from "./chunk-GOSPV2DU.mjs";

// trigger/lib/graph-resolve.ts
init_esm();
function getSourceResult(edges, targetId, targetHandle, results) {
  const exact = edges.find((e) => e.target === targetId && e.targetHandle === targetHandle);
  if (exact) {
    return results.get(exact.source);
  }
  const loose = edges.filter(
    (e) => e.target === targetId && (e.targetHandle === null || e.targetHandle === void 0 || e.targetHandle === "")
  );
  if (loose.length === 1) {
    const only = loose[0];
    return only ? results.get(only.source) : void 0;
  }
  return void 0;
}
__name(getSourceResult, "getSourceResult");
function getFallbackTextFromSourceNodes(nodes, edges, llmNodeId) {
  const incoming = edges.filter((e) => e.target === llmNodeId);
  for (const e of incoming) {
    const src = nodes.find((n) => n.id === e.source);
    if (src?.type === "text" && src.data && typeof src.data === "object" && "text" in src.data) {
      const t = src.data.text;
      if (typeof t === "string" && t.trim().length > 0) return t;
    }
  }
  return void 0;
}
__name(getFallbackTextFromSourceNodes, "getFallbackTextFromSourceNodes");

export {
  getSourceResult,
  getFallbackTextFromSourceNodes
};
//# sourceMappingURL=chunk-UPJMLJVD.mjs.map
