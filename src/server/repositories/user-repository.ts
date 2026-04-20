// ---------------------------------------------------------------------
// <copyright file="user-repository.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import type { User } from "@prisma/client";
import { getPrismaClient } from "@/lib/db/client";

export type UpsertUserInput = Readonly<{
  clerkUserId: string;
  email: string;
  name?: string | null;
  imageUrl?: string | null;
}>;

export async function upsertUser(input: UpsertUserInput): Promise<User> {
  const prisma = getPrismaClient();
  const normalizedName = input.name ?? null;
  const normalizedImageUrl = input.imageUrl ?? null;

  return prisma.user.upsert({
    where: {
      clerkUserId: input.clerkUserId,
    },
    create: {
      clerkUserId: input.clerkUserId,
      email: input.email,
      name: normalizedName,
      imageUrl: normalizedImageUrl,
    },
    update: {
      email: input.email,
      name: normalizedName,
      imageUrl: normalizedImageUrl,
    },
  });
}
