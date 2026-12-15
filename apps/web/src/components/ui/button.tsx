import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

// Heights come from the scale: padding + line height.
// default 10 + 24 + 10 = 44 (touch target), sm 6 + 20 + 6 = 32.
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-6 rounded-10 font-semibold whitespace-nowrap transition-colors outline-none select-none disabled:pointer-events-none disabled:opacity-50 aria-invalid:ring-2 aria-invalid:ring-danger [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-20",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-hover",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-surface-highest active:bg-surface-highest",
        outline:
          "border border-input bg-field text-foreground hover:bg-surface active:bg-surface-high",
        ghost:
          "text-foreground hover:bg-surface-high active:bg-surface-highest aria-expanded:bg-surface-high",
        // On the deep green band only (bg-brand-800). Green text on white.
        inverse:
          "bg-field text-primary-strong hover:bg-primary-soft active:bg-primary-soft",
        destructive:
          "bg-danger text-white hover:bg-danger-strong active:bg-danger-strong",
        link: "h-auto px-0 text-primary-strong underline underline-offset-4 hover:text-primary",
      },
      size: {
        default: "h-44 px-17 text-16",
        sm: "h-32 gap-4 px-10 text-13 [&_svg:not([class*='size-'])]:size-16",
        lg: "h-44 w-full px-27 text-16",
        icon: "size-44",
        "icon-sm": "size-32 [&_svg:not([class*='size-'])]:size-16",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
