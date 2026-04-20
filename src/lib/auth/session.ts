// ---------------------------------------------------------------------
// <copyright file="session.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export type AuthSession = Readonly<{
  clerkUserId: string;
}>;

export async function requireAuthSession(): Promise<AuthSession> {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  return { clerkUserId: userId };
}
