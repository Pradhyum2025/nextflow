// ---------------------------------------------------------------------
// <copyright file="page.tsx" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-10">
      <SignIn forceRedirectUrl="/dashboard" />
    </main>
  );
}
