// ---------------------------------------------------------------------
// <copyright file="page.tsx" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { currentUser } from "@clerk/nextjs/server";
import { requireAuthSession } from "@/lib/auth/session";
import { WorkflowShell } from "@/features/workflows/components/workflow-shell";
import { parseWorkflowGraph } from "@/lib/workflows/parse-workflow-graph";
import { upsertUser } from "@/server/repositories/user-repository";
import {
  getOrCreateDefaultWorkflow,
  getUserByClerkId,
} from "@/server/repositories/workflow-repository";

export default async function DashboardPage() {
  const session = await requireAuthSession();

  const user = await currentUser();
  const primaryEmail = user?.primaryEmailAddress?.emailAddress;
  const displayName = user?.fullName ?? primaryEmail ?? "User";

  if (primaryEmail) {
    try {
      await upsertUser({
        clerkUserId: session.clerkUserId,
        email: primaryEmail,
        name: user?.fullName,
        imageUrl: user?.imageUrl,
      });
    } catch (error) {
      console.error("User sync failed", error);
    }
  }

  const dbUser = await getUserByClerkId(session.clerkUserId);
  if (!dbUser) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-6 py-16">
        <h1 className="text-xl font-semibold text-white">Account not ready</h1>
        <p className="mt-3 text-sm text-slate-300">
          We could not load your database profile yet. Ensure your Clerk user has a primary email,
          then refresh this page.
        </p>
      </main>
    );
  }

  const workflow = await getOrCreateDefaultWorkflow(dbUser.id);
  const initialGraph = parseWorkflowGraph(workflow.graphData);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[130rem] flex-col px-4 py-3  md:pt-6">
      <header className="mb-10 border-b border-white/[0.08] pb-6">
  <div className="flex items-start justify-between gap-4">
    
    <div className="flex flex-col gap-1.5">
      {/* Eyebrow */}
      <div className="flex items-center gap-2">
        <div className="h-1.5 w-1.5 rounded-full bg-violet-400" />
        <p className="text-[10px] font-semibold tracking-[0.25em] text-white/40 uppercase">
          Dashboard
        </p>
      </div>

      {/* Title */}
      <h1 className="text-2xl font-semibold tracking-tight text-white">
        Welcome back,{" "}
        <span className="bg-gradient-to-r from-violet-300 to-blue-300 bg-clip-text text-transparent">
          {displayName}
        </span>
      </h1>

      {/* Subtitle */}
      <p className="text-sm text-white/40 max-w-md">
        Your workflows, executions, and AI nodes are ready.
      </p>
    </div>

    {/* Live indicator */}
    <div className="flex shrink-0 items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
      </span>
      <span className="text-[11px] font-medium text-white/50">Live</span>
    </div>

  </div>
</header>

      <WorkflowShell
        displayName={displayName}
        workflowId={workflow.id}
        workflowName={workflow.name}
        initialGraph={initialGraph}
      />
    </main>
  );
}
