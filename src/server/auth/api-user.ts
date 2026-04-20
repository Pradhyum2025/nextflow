// ---------------------------------------------------------------------
// <copyright file="api-user.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { auth } from "@clerk/nextjs/server";
import type { User } from "@prisma/client";
import { getUserByClerkId } from "@/server/repositories/workflow-repository";

export type ApiUserContext = Readonly<{
  clerkUserId: string;
  user: User;
}>;

export async function getApiUserContext(): Promise<ApiUserContext | null> {
  const { userId } = await auth();
  if (!userId) return null;
  const user = await getUserByClerkId(userId);
  if (!user) return null;
  return { clerkUserId: userId, user };
}
