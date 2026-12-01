import React from 'react';
import { Inbox, AlertCircle, CalendarX, DollarSign, Activity } from 'lucide-react';

const EmptyState = ({
  icon: Icon = Inbox,
  title = 'Data Belum Tersedia',
  message = 'Belum ada data pada kriteria yang dipilih.',
  action = null
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-10 sm:p-12 text-center flex flex-col items-center justify-center">
      <div className="w-14 h-14 rounded-2xl bg-slate-50 border border-slate-200/80 text-slate-400 flex items-center justify-center mb-3">
        <Icon className="w-7 h-7" />
      </div>
      <h3 className="text-base font-bold text-slate-800">{title}</h3>
      <p className="text-xs text-slate-500 max-w-sm mt-1 leading-relaxed">{message}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
};

export default EmptyState;
