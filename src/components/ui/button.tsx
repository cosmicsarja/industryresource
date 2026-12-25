import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-[8px] border text-sm font-semibold tracking-[0.005em] cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:translate-y-[3px] active:shadow-none disabled:pointer-events-none disabled:opacity-55 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "border-[#224A87] bg-[linear-gradient(180deg,#4277C4_0%,#2D5FA8_100%)] text-primary-foreground shadow-[0_2px_0_rgba(29,64,118,0.52),0_8px_16px_-6px_rgba(45,95,168,0.30),inset_0_1px_0_rgba(255,255,255,0.28)] hover:brightness-105 hover:-translate-y-[1px]",
        action:
          "border-[#A94E16] bg-[linear-gradient(180deg,#E37C3A_0%,#D46520_100%)] text-action-foreground shadow-[0_2px_0_rgba(140,62,16,0.52),0_8px_18px_-6px_rgba(212,101,32,0.32),inset_0_1px_0_rgba(255,255,255,0.28)] hover:brightness-105 hover:-translate-y-[1px]",
        accent:
          "border-[#A94E16] bg-[linear-gradient(180deg,#E37C3A_0%,#D46520_100%)] text-action-foreground shadow-[0_2px_0_rgba(140,62,16,0.52),0_8px_18px_-6px_rgba(212,101,32,0.32),inset_0_1px_0_rgba(255,255,255,0.28)] hover:brightness-105 hover:-translate-y-[1px]",
        whatsapp:
          "border-[#135F44] bg-[linear-gradient(180deg,#28966E_0%,#197A58_100%)] text-whatsapp-foreground shadow-[0_2px_0_rgba(16,86,61,0.48),0_8px_16px_-6px_rgba(25,122,88,0.30),inset_0_1px_0_rgba(255,255,255,0.26)] hover:brightness-105 hover:-translate-y-[1px]",
        destructive:
          "border-danger bg-[linear-gradient(180deg,#D9382C_0%,#B42318_100%)] text-danger-foreground shadow-[0_2px_0_#7A160E,0_8px_16px_-6px_rgba(180,35,24,0.30),inset_0_1px_0_rgba(255,255,255,0.20)] hover:brightness-105 hover:-translate-y-[1px]",
        outline:
          "border-[#CFC7BE] bg-[linear-gradient(180deg,#FFFFFF_0%,#F4F1ED_100%)] text-ink shadow-[0_2px_0_#CFC7BE,0_6px_12px_-4px_rgba(34,29,25,0.10),inset_0_1px_0_rgba(255,255,255,1)] hover:border-primary hover:text-primary hover:-translate-y-[1px]",
        secondary:
          "border-[#D4CCC3] bg-[linear-gradient(180deg,#F2EEE9_0%,#E6E0D9_100%)] text-ink shadow-[0_2px_0_#C9C1B7,inset_0_1px_0_rgba(255,255,255,0.88)] hover:border-input-border hover:-translate-y-[1px]",
        ghost: "border-transparent text-ink hover:bg-muted hover:text-primary active:translate-y-0",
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
