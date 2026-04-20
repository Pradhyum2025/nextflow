// ---------------------------------------------------------------------
// <copyright file="api-response.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { NextResponse } from "next/server";

export type ApiEnvelope<T> = Readonly<{
  success: boolean;
  data?: T;
  error?: string;
}>;

export function apiSuccess<T>(data: T, status = 200): NextResponse<ApiEnvelope<T>> {
  return NextResponse.json({ success: true, data }, { status });
}

export function apiError(error: string, status: number): NextResponse<ApiEnvelope<never>> {
  return NextResponse.json({ success: false, error }, { status });
}
