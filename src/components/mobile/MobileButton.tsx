import * as React from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface MobileButtonProps extends ButtonProps {
  fullWidth?: boolean;
}

export function MobileButton({ fullWidth, className, size = "lg", ...props }: MobileButtonProps) {
  return (
    <Button
      size={size}
      className={cn("min-h-11 touch-manipulation", fullWidth && "w-full", className)}
      {...props}
    />
  );
}