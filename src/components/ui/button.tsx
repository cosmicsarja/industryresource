import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-[4px] border text-sm font-semibold tracking-[0.005em] cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:translate-y-px disabled:pointer-events-none disabled:opacity-55 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "border-primary-hover bg-primary text-primary-foreground hover:bg-primary-hover active:bg-footer",
        action:
          "border-action-hover bg-action text-action-foreground hover:bg-action-hover active:brightness-95",
        accent:
          "border-action-hover bg-action text-action-foreground hover:bg-action-hover active:brightness-95",
        whatsapp:
          "border-whatsapp-hover bg-whatsapp text-whatsapp-foreground hover:bg-whatsapp-hover active:brightness-95",
        destructive:
          "border-danger bg-danger text-danger-foreground hover:bg-danger/90 active:brightness-95",
        outline:
          "border-input-border bg-surface text-ink hover:border-primary hover:bg-page hover:text-primary active:bg-secondary",
        secondary:
          "border-border bg-secondary text-ink hover:border-input-border hover:bg-border/60",
        ghost: "border-transparent text-ink hover:bg-muted hover:text-primary",
        link: "border-transparent text-link underline-offset-4 hover:underline px-0 h-auto min-h-0 active:translate-y-0",
      },
      size: {
        default: "min-h-[40px] px-4 py-2",
        sm: "min-h-[36px] px-3 py-1.5 text-[13px]",
        lg: "min-h-[46px] px-6 py-2.5 text-base",
        touch: "min-h-[44px] px-4 py-2 text-sm",
        icon: "h-10 w-10 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, disabled, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    if (asChild) {
      return (
        <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props}>
          {children}
        </Comp>
      );
    }
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {children}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
