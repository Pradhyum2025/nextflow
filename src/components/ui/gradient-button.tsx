"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

type GradientButtonProps = Readonly<
  {
    children: ReactNode;
  } & ButtonHTMLAttributes<HTMLButtonElement>
>;

export function GradientButton({ children, className, ...props }: GradientButtonProps) {
  return (
    <button
      {...props}
      className={`rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50 ${className ?? ""}`}
    >
      {children}
    </button>
  );
}
