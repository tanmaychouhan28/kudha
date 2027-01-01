import React from 'react';

interface StatusBadgeProps {
  status: string;
}

const STATUS_MAP: Record<string, { label: string; style: string; pulse?: boolean }> = {
  REQUEST_SENT: {
    label: 'Request Sent',
    style: 'bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]',
  },
  DEALER_ACCEPTED: {
    label: 'Dealer Accepted',
    style: 'bg-[#E4F0E9] text-[#14452F] border border-[#BCE2C4]',
  },
  DEALER_ON_THE_WAY: {
    label: 'Dealer On The Way',
    style: 'bg-[#DCFCE7] text-[#14452F] border border-[#86EFAC]',
    pulse: true,
  },
  ARRIVING_SOON: {
    label: 'Arriving Soon',
    style: 'bg-[#CCFBF1] text-[#115E59] border border-[#5EEAD4]',
    pulse: true,
  },
  SCRAP_COLLECTED: {
    label: 'Scrap Collected',
    style: 'bg-[#E4F0E9] text-[#14452F] border border-[#86EFAC]',
  },
  COMPLETED: {
    label: 'Completed',
    style: 'bg-[#14452F] text-white border border-[#14452F]',
  },
  CANCELLED: {
    label: 'Cancelled',
    style: 'bg-[#F3F4F6] text-[#4B5563] border border-[#E5E7EB]',
  },
  REJECTED: {
    label: 'Rejected',
    style: 'bg-[#FEE2E2] text-[#991B1B] border border-[#FECACA]',
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const cfg = STATUS_MAP[status] || {
    label: status.replace(/_/g, ' '),
    style: 'bg-[#E4F0E9] text-[#1E2421] border border-[#E0E8E1]',
  };

  return (
    <span className={`k-badge ${cfg.style}`}>
      <span
        className={`w-1.5 h-1.5 rounded-full bg-current ${cfg.pulse ? 'k-pulse-dot' : 'opacity-80'}`}
      />
      {cfg.label}
    </span>
  );
};
