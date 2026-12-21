'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  as?: 'div' | 'article' | 'section';
  interactive?: boolean;
}

export function SpotlightCard({
  as: Tag = 'div',
  interactive = true,
  className,
  children,
  ...props
}: SpotlightCardProps) {
  return (
    <Tag
      className={cn(
        'rounded-lg border border-border bg-surface',
        interactive &&
          'transition-colors hover:border-primary/40 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-bg',
        className
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}
