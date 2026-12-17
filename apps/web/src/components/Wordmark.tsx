import { cn } from "@/lib/utils";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center font-heading text-18 font-bold tracking-tight', className)}>
      <span aria-hidden="true">
        <span className="font-bold text-brand-600">Jos</span>{" "}
        <span className="font-bold text-red-600">Strawberries</span>{" "}
        <span className="font-bold text-brand-600">&amp; Grains</span>
      </span>
      <span className="sr-only">Jos Strawberries and Grains</span>
    </span>
  );
}
