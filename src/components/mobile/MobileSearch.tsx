"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface MobileSearchProps {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  label?: string;
}

export function MobileSearch({
  value,
  onValueChange,
  placeholder = "Search…",
  className,
  label = "Search",
}: MobileSearchProps) {
  return (
    <div className={cn("w-full", className)}>
      <input
        type="search"
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className={cn(
          "h-11 w-full rounded-xl border border-zinc-200/80 bg-white px-4 text-sm",
          "text-zinc-900 placeholder:text-zinc-400",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/70",
          "dark:border-zinc-800/80 dark:bg-[#13151b] dark:text-zinc-100"
        )}
      />
    </div>
  );
}