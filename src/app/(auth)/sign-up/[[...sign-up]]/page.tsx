// ---------------------------------------------------------------------
// <copyright file="page.tsx" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-10">
      <SignUp forceRedirectUrl="/dashboard" />
    </main>
  );
}
