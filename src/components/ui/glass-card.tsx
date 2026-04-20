import type { HTMLAttributes, ReactNode } from "react";

type GlassCardProps = Readonly<
  {
    children: ReactNode;
  } & HTMLAttributes<HTMLDivElement>
>;

export function GlassCard({ children, className, ...props }: GlassCardProps) {
  return (
    <div
      {...props}
      className={`glass-surface rounded-2xl ${className ?? ""}`}
    >
      {children}
    </div>
  );
}
