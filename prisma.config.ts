// ---------------------------------------------------------------------
// <copyright file="prisma.config.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { config as loadEnv } from "dotenv";
import { defineConfig } from "prisma/config";

loadEnv({ path: ".env" });
loadEnv({ path: ".env.local", override: true });

const datasourceConfig = process.env["DATABASE_URL"]
  ? {
      datasource: {
        url: process.env["DATABASE_URL"],
      },
    }
  : {};

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  ...datasourceConfig,
});
