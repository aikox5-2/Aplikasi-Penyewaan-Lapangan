import React from 'react';
import { getBudgetStatusBadge, getEventStatusBadge, getTransactionTypeBadge } from '../../utils/formatters';

export const BudgetBadge = ({ status }) => {
  const meta = getBudgetStatusBadge(status);
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${meta.bgClass}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
      {meta.text}
    </span>
  );
};

export const EventStatusBadge = ({ status }) => {
  const meta = getEventStatusBadge(status);
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${meta.bgClass}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
      {meta.text}
    </span>
  );
};

export const TransactionTypeBadge = ({ type }) => {
  const meta = getTransactionTypeBadge(type);
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${meta.bgClass}`}>
      <span>{meta.prefix}</span>
      {meta.text}
    </span>
  );
};
