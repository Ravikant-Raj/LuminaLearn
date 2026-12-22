import * as React from "react";
import { cn } from "@/lib/utils";

export interface MobileCardProps {
  title?: string;
  subtitle?: string;
  meta?: React.ReactNode;
  trailing?: React.ReactNode;
  onClick?: () => void;
  className?: string;
  children?: React.ReactNode;
}

export function MobileCard({
  title,
  subtitle,
  meta,
  trailing,
  onClick,
  className,
  children,
}: MobileCardProps) {
  const interactive = Boolean(onClick);

  const Tag = interactive ? "button" : "div";

  return (
    <Tag
      {...(interactive
        ? { type: "button" as const, onClick }
        : {})}
      className={cn(
        "flex w-full items-start gap-3 rounded-xl border border-zinc-200/80 bg-white p-4 text-left shadow-xs",
        "dark:border-zinc-800/80 dark:bg-[#13151b]",
        interactive &&
          "cursor-pointer transition-colors active:bg-zinc-50 dark:active:bg-zinc-800/60",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/70",
        className
      )}
    >
      <div className="min-w-0 flex-1">
        {title && (
          <h3 className="truncate text-sm font-medium text-zinc-900 dark:text-white">{title}</h3>
        )}
        {subtitle && (
          <p className="mt-0.5 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">{subtitle}</p>
        )}
        {meta && <div className="mt-2 text-xs text-zinc-400 dark:text-zinc-500">{meta}</div>}
        {children}
      </div>
      {trailing && <div className="shrink-0">{trailing}</div>}
    </Tag>
  );
}