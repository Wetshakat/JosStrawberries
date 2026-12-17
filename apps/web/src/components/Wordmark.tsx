import { cn } from "@/lib/utils";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center font-heading text-18 font-bold tracking-tight text-foreground', className)}>
      <span aria-hidden="true">Jos Strawberries <span className="text-brand-600">&amp; Grains</span></span>
      <span className="sr-only">Jos Strawberries and Grains</span>
    </span>
  );
}
