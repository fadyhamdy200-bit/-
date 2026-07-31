import { InstallmentItem } from '../types';

export interface CustomerCommitmentInfo {
  status: 'COMMITTED' | 'OVERDUE' | 'CRITICAL';
  statusLabel: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  overdueMonthsCount: number;
  overdueInstallmentsCount: number;
  totalOverdueAmount: number;
  summaryText: string;
}

export function calculateCustomerCommitment(
  customerId: string,
  allInstallments: InstallmentItem[]
): CustomerCommitmentInfo {
  const customerItems = allInstallments.filter((i) => i.customerId === customerId);
  const todayStr = new Date().toISOString().split('T')[0];

  const overdueItems = customerItems.filter((i) => {
    if (i.status === 'OVERDUE') return true;
    if ((i.status === 'PENDING' || i.status === 'PARTIAL') && i.dueDate < todayStr) return true;
    return false;
  });

  const overdueInstallmentsCount = overdueItems.length;
  const totalOverdueAmount = overdueItems.reduce(
    (acc, i) => acc + (i.amount - (i.paidAmount || 0)),
    0
  );

  const overdueMonthsCount = overdueInstallmentsCount;

  if (overdueInstallmentsCount === 0) {
    return {
      status: 'COMMITTED',
      statusLabel: 'ملتزم بالسداد (مستقر)',
      badgeBg: 'bg-emerald-100',
      badgeText: 'text-emerald-800',
      badgeBorder: 'border-emerald-300',
      overdueMonthsCount: 0,
      overdueInstallmentsCount: 0,
      totalOverdueAmount: 0,
      summaryText: 'جميع الأقساط مسددة في مواعيدها بانتظام',
    };
  } else if (overdueInstallmentsCount < 3) {
    return {
      status: 'OVERDUE',
      statusLabel: `متأخر عن السداد (${overdueMonthsCount} ${overdueMonthsCount === 1 ? 'شهر / قسط' : 'أشهر / أقساط'})`,
      badgeBg: 'bg-amber-100',
      badgeText: 'text-amber-900',
      badgeBorder: 'border-amber-300',
      overdueMonthsCount,
      overdueInstallmentsCount,
      totalOverdueAmount,
      summaryText: `متأخر في سداد ${overdueInstallmentsCount} قسط بقيمة إجمالية ${totalOverdueAmount} ج.م`,
    };
  } else {
    return {
      status: 'CRITICAL',
      statusLabel: `غير ملتزم (متأخر ${overdueMonthsCount} أشهر - مخاطر عالية)`,
      badgeBg: 'bg-red-100',
      badgeText: 'text-red-900',
      badgeBorder: 'border-red-300',
      overdueMonthsCount,
      overdueInstallmentsCount,
      totalOverdueAmount,
      summaryText: `تراكم متأخرات لمدة ${overdueMonthsCount} أشهر متتالية!`,
    };
  }
}

export function getCleanEgyptianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    return '2' + digits;
  }
  if (!digits.startsWith('2')) {
    return '2' + digits;
  }
  return digits;
}
