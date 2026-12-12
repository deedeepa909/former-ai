import React from 'react';
import { Info } from 'lucide-react';
import { DEMO_BANNER_TEXT } from '../../data/demoData';

interface DemoBadgeProps {
  compact?: boolean;
  className?: string;
}

export const DemoBadge: React.FC<DemoBadgeProps> = ({
  compact = false,
  className = '',
}) => {
  return (
    <div
      role="status"
      aria-label={DEMO_BANNER_TEXT}
      className={`inline-flex items-center gap-2 rounded-full border border-[#FFE2AD] bg-[#FFF8ED] px-3 py-1 text-xs font-medium text-[#B87520] ${
        compact ? 'px-2.5 py-0.5 text-[11px]' : ''
      } ${className}`}
    >
      <Info className="h-3.5 w-3.5 shrink-0 text-[#B87520]" strokeWidth={2} />
      <span className="truncate">{DEMO_BANNER_TEXT}</span>
    </div>
  );
};
