import { cva, type VariantProps } from "class-variance-authority";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "group inline-flex items-center gap-2 rounded-full font-medium whitespace-nowrap transition-[background-color,color,box-shadow,transform] duration-300 ease-out-expo active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "bg-walnut text-on-accent shadow-[0_10px_30px_-12px_rgb(117_82_52/0.6)] hover:bg-ink hover:shadow-[0_14px_34px_-12px_rgb(51_36_26/0.55)]",
        ghost: "text-ink ring-1 ring-line ring-inset hover:bg-surface",
      },
      size: {
        md: "h-12 px-6 text-[0.95rem]",
        lg: "h-14 px-8 text-base",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type Props = React.AnchorHTMLAttributes<HTMLAnchorElement> &
  VariantProps<typeof buttonVariants>;

export function ButtonLink({
  className,
  variant,
  size,
  children,
  ...props
}: Props) {
  return (
    <a className={cn(buttonVariants({ variant, size }), className)} {...props}>
      {children}
      {variant !== "ghost" && (
        <ArrowUpRight
          aria-hidden
          className="ease-out-expo size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        />
      )}
    </a>
  );
}
