import { cn } from "@/lib/utils";

export function Card({ className, children, as = "div", ...rest }: React.HTMLAttributes<HTMLElement> & { as?: "div" | "section" | "article" }) {
  return (
    <CardEl as={as} className={cn("min-w-0 rounded-lg border border-line bg-surface shadow-card", className)} {...rest}>
      {children}
    </CardEl>
  );
}
export function CardHeader({ title, subtitle, action, className, icon }: { title: React.ReactNode; subtitle?: React.ReactNode; action?: React.ReactNode; className?: string; icon?: React.ReactNode }) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-x-3 gap-y-2 px-5 pt-4.5 pb-3", className)}>
      <div className="flex min-w-0 items-start gap-2.5">
        {icon && <div className="mt-0.5 text-ink-400">{icon}</div>}
        <div className="min-w-0">
          <h3 className="text-[14.5px] font-semibold tracking-[-0.01em] text-ink-900">{title}</h3>
          {subtitle && <p className="mt-0.5 text-[12.5px] text-ink-500">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}
export function CardBody({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("px-5 pb-5", className)}>{children}</div>;
}
export function Divider({ className }: { className?: string }) {
  return <div className={cn("h-px bg-line", className)} />;
}

function CardEl({ as, ...p }: React.HTMLAttributes<HTMLElement> & { as: "div" | "section" | "article" }) {
  if (as === "section") return <section {...p} />;
  if (as === "article") return <article {...p} />;
  return <div {...(p as React.HTMLAttributes<HTMLDivElement>)} />;
}
