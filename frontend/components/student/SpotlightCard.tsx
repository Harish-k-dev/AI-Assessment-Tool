'use client';

import React, { useRef } from 'react';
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
  style,
  ...props
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || e.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    ref.current.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
    ref.current.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
  };

  return (
    <Tag
      ref={ref}
      onPointerMove={handlePointerMove}
      style={style}
      className={cn(
        'spotlight-card rounded-2xl border border-border bg-surface shadow-sm transition-all duration-200',
        interactive &&
          'hover:-translate-y-1 hover:scale-[1.005] hover:border-primary/45 hover:shadow-md focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-bg',
        className
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}
