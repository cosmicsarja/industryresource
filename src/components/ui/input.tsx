import * as React from "react";

import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex min-h-[44px] md:min-h-[40px] w-full rounded-[4px] border border-input-border bg-surface px-3 py-2 text-base md:text-sm text-ink placeholder:text-muted-text transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-ink hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:border-primary disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-65 aria-[invalid=true]:border-danger",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
