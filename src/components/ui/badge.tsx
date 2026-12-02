import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold",
  {
    variants: {
      variant: {
        default: "bg-emerald-50 text-emerald-800",
        muted: "bg-stone-100 text-stone-700",
        warn: "bg-orange-50 text-orange-800",
        danger: "bg-red-50 text-red-700",
        sky: "bg-sky-50 text-sky-800",
        indigo: "bg-indigo-50 text-indigo-800",
        amber: "bg-amber-50 text-amber-800",
        teal: "bg-teal-50 text-teal-800",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge };
