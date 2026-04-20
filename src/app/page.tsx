// ---------------------------------------------------------------------
// <copyright file="page.tsx" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { UserButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { LandingPageClient } from "@/components/landing/landing-page-client";

export default async function HomePage() {
  const { userId } = await auth();
  const isAuthenticated = Boolean(userId);

  return (
    <>
      <LandingPageClient isAuthenticated={isAuthenticated} />
      {isAuthenticated ? (
        <div className="fixed right-4 bottom-4 z-40">
          <UserButton />
        </div>
      ) : null}
    </>
  );
}
