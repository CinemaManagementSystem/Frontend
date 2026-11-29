import React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'warning' | 'success' | 'destructive';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'secondary',
  size = 'md',
  className,
  ...props
}) => {
  const variantStyles = {
    primary: 'bg-[#E50914]/15 text-[#ffb4aa] border-[#E50914]/35',
    secondary: 'bg-[#262E40]/60 text-[#A0A7B4] border-[#262E40]',
    outline: 'border-[#f9bc45]/35 text-[#f9bc45] bg-[#f9bc45]/10',
    warning: 'bg-[#F5B942]/15 text-[#F5B942] border-[#F5B942]/30',
    success: 'bg-[#22C55E]/15 text-[#4ae176] border-[#22C55E]/30',
    destructive: 'bg-[#EF4444]/15 text-[#ffb4ab] border-[#EF4444]/30',
  };

  const sizeStyles = {
    sm: 'text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full',
    md: 'text-xs font-semibold px-2.5 py-1 rounded-full',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center font-medium border transition-colors',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};
