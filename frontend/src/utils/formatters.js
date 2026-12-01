export const formatRupiah = (amount) => {
  if (amount === null || amount === undefined || isNaN(amount)) return 'Rp0';
  const num = Math.round(Number(amount));
  return 'Rp' + num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

export const formatDateIndo = (dateStr) => {
  if (!dateStr) return '-';
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  } catch (e) {
    return dateStr;
  }
};

export const formatDateIndonesia = (dateStr) => {
  return formatDateIndo(dateStr);
};

export const formatDateTimeIndo = (dateTimeStr) => {
  if (!dateTimeStr) return '-';
  try {
    const date = new Date(dateTimeStr);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (e) {
    return dateTimeStr;
  }
};

export const formatTimeShort = (timeStr) => {
  if (!timeStr) return '-';
  return timeStr.slice(0, 5);
};

export const getBookingStatusBadge = (status) => {
  const s = (status || '').toLowerCase();
  switch (s) {
    case 'dikonfirmasi':
      return {
        label: 'Dikonfirmasi',
        color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        bgClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dotClass: 'bg-emerald-500'
      };
    case 'menunggu_pembayaran':
      return {
        label: 'Menunggu Pembayaran',
        color: 'bg-amber-50 text-amber-700 border-amber-200',
        bgClass: 'bg-amber-50 text-amber-700 border-amber-200',
        dotClass: 'bg-amber-500'
      };
    case 'selesai':
      return {
        label: 'Selesai',
        color: 'bg-blue-50 text-blue-700 border-blue-200',
        bgClass: 'bg-blue-50 text-blue-700 border-blue-200',
        dotClass: 'bg-blue-500'
      };
    case 'dibatalkan':
      return {
        label: 'Dibatalkan',
        color: 'bg-rose-50 text-rose-700 border-rose-200',
        bgClass: 'bg-rose-50 text-rose-700 border-rose-200',
        dotClass: 'bg-rose-500'
      };
    default:
      return {
        label: status || '-',
        color: 'bg-slate-100 text-slate-700 border-slate-200',
        bgClass: 'bg-slate-100 text-slate-700 border-slate-200',
        dotClass: 'bg-slate-400'
      };
  }
};

export const formatStatusBadge = (status) => {
  return getBookingStatusBadge(status);
};

export const getFieldStatusBadge = (status) => {
  if (status === 'aktif') {
    return {
      label: 'Aktif',
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      bgClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dotClass: 'bg-emerald-500'
    };
  }
  return {
    label: 'Dalam Perbaikan',
    color: 'bg-amber-50 text-amber-800 border-amber-300',
    bgClass: 'bg-amber-50 text-amber-800 border-amber-300',
    dotClass: 'bg-amber-500'
  };
};
