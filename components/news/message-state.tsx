import { LogoBadge } from "@/components/layout/logo";

/** Shared layout for empty, not-found and error states. */
export function MessageState({ title, children, actions, heading: Tag = "h2" }: {
  title: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  heading?: "h1" | "h2";
}) {
  return (
    <div className="flex flex-col items-center rounded-4xl bg-card px-6 py-16 text-center sm:py-24">
      <LogoBadge className="size-24 rounded-4xl" />
      <Tag className="mt-8 text-3xl font-bold tracking-tight">{title}</Tag>
      {children && <div className="mt-3 max-w-md text-lg leading-relaxed text-muted-foreground">{children}</div>}
      {actions && <div className="mt-8 flex flex-wrap justify-center gap-3">{actions}</div>}
    </div>
  );
}
