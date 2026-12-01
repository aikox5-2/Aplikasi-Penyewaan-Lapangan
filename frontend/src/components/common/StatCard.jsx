import React from 'react';
import { motion } from 'framer-motion';

const StatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  variant = 'default', // 'default', 'success', 'danger', 'primary', 'warning'
  badge,
  delay = 0
}) => {
  const variantStyles = {
    default: {
      bg: 'bg-white',
      border: 'border-slate-200/80',
      iconBg: 'bg-slate-100 text-slate-700',
      valueColor: 'text-slate-900'
    },
    success: {
      bg: 'bg-white',
      border: 'border-emerald-200/80',
      iconBg: 'bg-emerald-50 text-emerald-600',
      valueColor: 'text-emerald-700'
    },
    danger: {
      bg: 'bg-white',
      border: 'border-rose-200/80',
      iconBg: 'bg-rose-50 text-rose-600',
      valueColor: 'text-rose-700'
    },
    primary: {
      bg: 'bg-white',
      border: 'border-blue-200/80',
      iconBg: 'bg-blue-50 text-blue-600',
      valueColor: 'text-blue-700'
    },
    warning: {
      bg: 'bg-white',
      border: 'border-amber-200/80',
      iconBg: 'bg-amber-50 text-amber-600',
      valueColor: 'text-amber-700'
    }
  };

  const style = variantStyles[variant] || variantStyles.default;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: delay * 0.05 }}
      whileHover={{ y: -2, transition: { duration: 0.15 } }}
      className={`p-5 rounded-xl border ${style.border} ${style.bg} shadow-sm hover:shadow-md transition-all duration-200 relative overflow-hidden`}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{title}</p>
          <div className="flex items-center gap-2 mt-1">
            <h3 className={`text-2xl font-bold tracking-tight ${style.valueColor}`}>{value}</h3>
          </div>
          {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
        </div>

        <div className="flex flex-col items-end gap-2">
          {Icon && (
            <div className={`p-2.5 rounded-lg ${style.iconBg}`}>
              <Icon className="w-5 h-5" />
            </div>
          )}
          {badge && <div>{badge}</div>}
        </div>
      </div>
    </motion.div>
  );
};

export default StatCard;
