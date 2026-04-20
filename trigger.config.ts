// ---------------------------------------------------------------------
// <copyright file="trigger.config.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { defineConfig } from "@trigger.dev/sdk";

export default defineConfig({
  project: process.env["TRIGGER_PROJECT_REF"] ?? "nextflow-placeholder",
  dirs: ["./trigger"],
  maxDuration: 3600,
});
