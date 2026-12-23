import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-[4px] border px-2 py-0.5 text-[13px] font-medium leading-tight transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1",
  {
    variants: {
      variant: {
        default: "border-primary/25 bg-primary/10 text-primary",
        secondary: "border-border bg-secondary text-ink",
        destructive: "border-danger/30 bg-danger-bg text-danger",
        outline: "border-border bg-surface text-muted-text",
        success: "border-success/25 bg-success-bg text-success",
        warning: "border-premium/25 bg-premium-bg text-premium",
        premium: "border-premium/25 bg-premium-bg text-premium",
        accent: "border-action/25 bg-action/10 text-action",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
