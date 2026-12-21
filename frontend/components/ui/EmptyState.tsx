interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-lg border border-border bg-surface px-6 py-8">
      <h3 className="font-heading text-sm font-semibold text-fg">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted-fg">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
