import React from 'react';
import { TrendingUp, TrendingDown, LucideIcon } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: string;
  change?: number;
  isPercentageChange?: boolean;
  icon: LucideIcon;
  subtext?: string;
}

export const KPICard: React.FC<KPICardProps> = ({
  title,
  value,
  change,
  isPercentageChange = true,
  icon: Icon,
  subtext = 'vs previous period'
}) => {
  const isPositive = change !== undefined && change >= 0;

  return (
    <div className="bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-slate-800/50 p-6 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 flex items-center justify-between">
      {/* Metrics */}
      <div className="space-y-2.5">
        <p className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider">
          {title}
        </p>
        <h3 className="text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight">
          {value}
        </h3>
        
        {change !== undefined && (
          <div className="flex items-center gap-1.5 mt-1">
            <span
              className={`flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                isPositive
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
              }`}
            >
              {isPositive ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
              <span>
                {isPositive ? '+' : ''}
                {change.toFixed(1)}
                {isPercentageChange ? '%' : ''}
              </span>
            </span>
            <span className="text-[10px] text-gray-400 dark:text-slate-500 font-semibold uppercase">
              {subtext}
            </span>
          </div>
        )}
      </div>

      {/* Rounded Icon */}
      <div className="h-12 w-12 rounded-xl bg-brand-500/10 dark:bg-brand-500/20 text-brand-500 dark:text-brand-400 flex items-center justify-center border border-brand-500/20 shadow-sm">
        <Icon size={20} />
      </div>
    </div>
  );
};
export default KPICard;
