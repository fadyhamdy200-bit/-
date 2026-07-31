import React, { useState } from 'react';
import {
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Receipt,
  Phone,
  MessageSquare,
  Printer,
  X,
  Share2,
  Calendar,
  Building2,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { Customer, InstallmentPlan, InstallmentItem } from '../types';
import { storage } from '../services/storage';
import { formatCurrency, formatDateArabic, getDaysDiff } from '../lib/formatters';
import { calculateCustomerCommitment } from '../lib/customerStatus';
import { CustomerContactActions } from './CustomerContactActions';

interface InstallmentCollectionViewProps {
  customers: Customer[];
  plans: InstallmentPlan[];
  installments: InstallmentItem[];
  selectedCustomerId?: string;
  onPaymentProcessed: () => void;
}

export const InstallmentCollectionView: React.FC<InstallmentCollectionViewProps> = ({
  customers,
  plans,
  installments,
  selectedCustomerId: initialCustomerId,
  onPaymentProcessed,
}) => {
  const [filterCustomerId, setFilterCustomerId] = useState<string>(initialCustomerId || '');
  const [statusFilter, setStatusFilter] = useState<string>('ALL'); // ALL, OVERDUE, DUE_SOON, PAID, PENDING
  const [searchQuery, setSearchQuery] = useState<string>('');

// Payment Modal State
  const [paymentItem, setPaymentItem] = useState<InstallmentItem | null>(null);
  const [paymentType, setPaymentType] = useState<'FULL' | 'PARTIAL'>('FULL');
  const [customPaidAmount, setCustomPaidAmount] = useState<number | ''>('');
  const [rolloverNext, setRolloverNext] = useState<boolean>(true);
  const [paymentNotes, setPaymentNotes] = useState<string>('');
  const [activeReceipt, setActiveReceipt] = useState<{
    item: InstallmentItem;
    receiptNo: string;
    customer: Customer;
    plan: InstallmentPlan;
    paidAmountToday: number;
    rolloverAmount: number;
  } | null>(null);

  // Helper to open payment modal with prefilled defaults
  const handleOpenPaymentModal = (item: InstallmentItem) => {
    const remainingToPay = item.amount - (item.paidAmount || 0);
    setPaymentItem(item);
    setPaymentType('FULL');
    setCustomPaidAmount(remainingToPay);
    setRolloverNext(true);
    setPaymentNotes('');
  };

  // Filtered Customer list for dropdown search
  const filteredCustomers = customers.filter((c) => {
    const q = searchQuery.toLowerCase();
    return c.name.toLowerCase().includes(q) || c.phone.includes(q) || c.nationalId.includes(q);
  });

  const currentCustomer = customers.find((c) => c.id === filterCustomerId) || (filteredCustomers.length > 0 ? filteredCustomers[0] : null);
  const currentCustomerPlans = currentCustomer ? plans.filter((p) => p.customerId === currentCustomer.id) : [];

  // Current customer installments
  let customerInstallments = currentCustomer
    ? installments.filter((i) => i.customerId === currentCustomer.id)
    : [];

  const todayStr = new Date().toISOString().split('T')[0];

  if (statusFilter === 'OVERDUE') {
    customerInstallments = customerInstallments.filter((i) => i.status === 'OVERDUE');
  } else if (statusFilter === 'DUE_SOON') {
    customerInstallments = customerInstallments.filter((i) => {
      if (i.status !== 'PENDING' && i.status !== 'PARTIAL') return false;
      const diff = (new Date(i.dueDate).getTime() - new Date(todayStr).getTime()) / (1000 * 3600 * 24);
      return diff >= 0 && diff <= 7;
    });
  } else if (statusFilter === 'PAID') {
    customerInstallments = customerInstallments.filter((i) => i.status === 'PAID');
  } else if (statusFilter === 'PENDING') {
    customerInstallments = customerInstallments.filter((i) => i.status === 'PENDING' || i.status === 'PARTIAL');
  }

  // Financial summary for selected customer
  const totalCustomerAmount = currentCustomerPlans.reduce((acc, p) => acc + p.totalAmount, 0);
  const totalPaidAmount = customerInstallments.reduce(
    (acc, i) => acc + (i.paidAmount || (i.status === 'PAID' ? i.amount : 0)),
    0
  );
  const totalRemainingAmount = Math.max(0, totalCustomerAmount - totalPaidAmount);

  // Process payment action
  const handleConfirmPayment = () => {
    if (!paymentItem) return;

    try {
      const remainingForThis = paymentItem.amount - (paymentItem.paidAmount || 0);
      const paidToday = paymentType === 'FULL'
        ? remainingForThis
        : (typeof customPaidAmount === 'number' ? customPaidAmount : Number(customPaidAmount) || 0);

      if (paidToday <= 0) {
        alert('برجاء إدخال مبلغ سداد صحيح أكبر من 0');
        return;
      }

      const { updatedItem, receiptNo, rolloverAmount } = storage.payInstallment(
        paymentItem.id,
        paymentNotes,
        paidToday,
        rolloverNext
      );

      const plan = plans.find((p) => p.id === paymentItem.planId);

      if (currentCustomer && plan) {
        setActiveReceipt({
          item: updatedItem,
          receiptNo,
          customer: currentCustomer,
          plan,
          paidAmountToday: paidToday,
          rolloverAmount,
        });
      }

      setPaymentItem(null);
      setPaymentNotes('');
      onPaymentProcessed();
    } catch (err: any) {
      alert(err.message || 'حدث خطأ أثناء تسجيل السداد');
    }
  };

  // WhatsApp quick link generator
  const getWhatsAppLink = (cust: Customer, item?: InstallmentItem) => {
    let cleanPhone = cust.phone.replace(/[^0-9]/g, '');
    if (cleanPhone.startsWith('0')) {
      cleanPhone = '20' + cleanPhone.substring(1); // Egypt country code
    }

    const plan = plans.find((p) => p.customerId === cust.id);
    const amountStr = item ? `${item.amount} ج.م` : 'القسط الشهري';
    const monthStr = item ? `قسط شهر ${item.installmentNumber} (${item.dueDate})` : 'الأقساط المستحقة';

    const message = `السلام عليكم أ/ ${cust.name}، نود تذكيركم بموعد سداد ${monthStr} الخاص بـ (${plan?.productName || 'التقسيط'}) بمبلغ ${amountStr}. شاكرين حسن تعاونكم.`;

    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header & Filter Search Bar */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <Receipt className="w-6 h-6 text-emerald-600" />
              <span>إدارة وتحصيل الأقساط الشهرية</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              فلترة العملاء، استعراض حالة الأقساط المتبقية، وتسجيل السداد الفوري مع إصدار إيصال معتمد.
            </p>
          </div>

          {/* Quick Status Filter Tabs */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg transition ${
                statusFilter === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              الكل
            </button>
            <button
              onClick={() => setStatusFilter('OVERDUE')}
              className={`px-3 py-1.5 rounded-lg transition ${
                statusFilter === 'OVERDUE' ? 'bg-red-500 text-white shadow-sm' : 'text-red-600 hover:bg-red-50'
              }`}
            >
              المتأخرات
            </button>
            <button
              onClick={() => setStatusFilter('DUE_SOON')}
              className={`px-3 py-1.5 rounded-lg transition ${
                statusFilter === 'DUE_SOON' ? 'bg-amber-500 text-white shadow-sm' : 'text-amber-700 hover:bg-amber-50'
              }`}
            >
              مستحقة قريباً
            </button>
            <button
              onClick={() => setStatusFilter('PAID')}
              className={`px-3 py-1.5 rounded-lg transition ${
                statusFilter === 'PAID' ? 'bg-emerald-600 text-white shadow-sm' : 'text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              المسددة
            </button>
          </div>
        </div>

        {/* Customer Select Dropdown + Search Box */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2 border-t border-slate-100">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
            <input
              type="text"
              placeholder="ابحث باسم العميل، الهواتف أو الرقم القومي..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pr-10 pl-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="md:col-span-7">
            <select
              value={filterCustomerId}
              onChange={(e) => setFilterCustomerId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">-- اختر عميلاً لعرض كشف الأقساط --</option>
              {filteredCustomers.map((c) => {
                const commit = calculateCustomerCommitment(c.id, installments);
                return (
                  <option key={c.id} value={c.id}>
                    {c.name} - هاتف: {c.phone} - [{commit.statusLabel}]
                  </option>
                );
              })}
            </select>
          </div>
        </div>
      </div>

      {/* Selected Customer Dashboard Card */}
      {currentCustomer ? (
        (() => {
          const commitment = calculateCustomerCommitment(currentCustomer.id, installments);
          return (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="text-xl font-extrabold text-slate-900">{currentCustomer.name}</h3>
                      {/* Commitment Badge */}
                      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border text-xs font-black ${commitment.badgeBg} ${commitment.badgeText} ${commitment.badgeBorder}`}>
                        {commitment.status === 'COMMITTED' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                        {commitment.status === 'OVERDUE' && <Clock className="w-3.5 h-3.5 text-amber-600" />}
                        {commitment.status === 'CRITICAL' && <ShieldAlert className="w-3.5 h-3.5 text-red-600" />}
                        <span>{commitment.statusLabel}</span>
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      رقم هاتف: <span className="font-bold text-slate-800 dir-ltr ml-2">{currentCustomer.phone}</span> | القومي: <span className="font-bold text-slate-800 dir-ltr">{currentCustomer.nationalId}</span>
                    </p>
                    <p className="text-xs text-slate-500">العنوان: {currentCustomer.address || 'غير محدد'}</p>
                  </div>

                  {/* Direct Communication Buttons (Call, WhatsApp, SMS) */}
                  <CustomerContactActions
                    customer={currentCustomer}
                    overdueMonths={commitment.overdueMonthsCount}
                    overdueAmount={commitment.totalOverdueAmount}
                  />
                </div>

            {/* Financial Totals Pill Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60">
                <div className="text-xs text-slate-500 font-semibold mb-1">إجمالي التمويل المستحق</div>
                <div className="text-lg font-black text-slate-900 dir-ltr">{formatCurrency(totalCustomerAmount)}</div>
              </div>
              <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200/60">
                <div className="text-xs text-emerald-800 font-semibold mb-1">إجمالي المبالغ المسددة</div>
                <div className="text-lg font-black text-emerald-700 dir-ltr">{formatCurrency(totalPaidAmount)}</div>
              </div>
              <div className="bg-amber-50 p-4 rounded-xl border border-amber-200/60">
                <div className="text-xs text-amber-800 font-semibold mb-1">المتبقي غير المسدد</div>
                <div className="text-lg font-black text-amber-700 dir-ltr">{formatCurrency(totalRemainingAmount)}</div>
              </div>
            </div>
          </div>

          {/* Installments Breakdown Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h4 className="font-extrabold text-slate-900 text-base">جدول أقساط العميل وحالة السداد</h4>
              <span className="text-xs font-semibold text-slate-500">
                إجمالي الأقساط: {customerInstallments.length}
              </span>
            </div>

            {customerInstallments.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                لا توجد أقساط مطابقة للفلتر المحدد لهذا العميل.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead className="bg-slate-100/80 text-slate-700 text-xs font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-3.5 px-4">رقم القسط</th>
                      <th className="py-3.5 px-4">تاريخ الاستحقاق</th>
                      <th className="py-3.5 px-4">مبلغ القسط</th>
                      <th className="py-3.5 px-4">حالة القسط</th>
                      <th className="py-3.5 px-4">تاريخ السداد / الإيصال</th>
                      <th className="py-3.5 px-4 text-center">الإجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {customerInstallments.map((item) => {
                      const daysDiff = getDaysDiff(item.dueDate);
                      const isOverdue = item.status === 'OVERDUE' || (item.status === 'PENDING' && daysDiff > 0);
                      const isPaid = item.status === 'PAID';

                      return (
                        <tr key={item.id} className="hover:bg-slate-50 transition">
                          <td className="py-4 px-4 font-bold text-slate-900">
                            قسط شهر ({item.installmentNumber})
                          </td>
                          <td className="py-4 px-4 font-semibold text-slate-700 dir-ltr text-right">
                            {item.dueDate}
                          </td>
                          <td className="py-4 px-4 font-black text-slate-900 dir-ltr text-right">
                            {formatCurrency(item.amount)}
                          </td>
                          <td className="py-4 px-4">
                            {isPaid ? (
                              <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-1 rounded-full">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                مسدد بالكامل
                              </span>
                            ) : item.status === 'PARTIAL' ? (
                              <span className="inline-flex items-center gap-1 bg-blue-100 text-blue-800 text-xs font-bold px-2.5 py-1 rounded-full">
                                <Clock className="w-3.5 h-3.5" />
                                سداد جزئي ({formatCurrency(item.paidAmount || 0)})
                              </span>
                            ) : isOverdue ? (
                              <span className="inline-flex items-center gap-1 bg-red-100 text-red-800 text-xs font-bold px-2.5 py-1 rounded-full">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                متأخر ({daysDiff} يوم)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 text-xs font-bold px-2.5 py-1 rounded-full">
                                <Clock className="w-3.5 h-3.5" />
                                غير مسدد
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-4 text-xs text-slate-500">
                            {isPaid || item.status === 'PARTIAL' ? (
                              <div>
                                <span className="font-semibold text-slate-800">{item.paidDate}</span>
                                {item.receiptNo && (
                                  <span className="block text-[11px] text-emerald-700 font-bold">{item.receiptNo}</span>
                                )}
                              </div>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="py-4 px-4 text-center">
                            {!isPaid ? (
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  onClick={() => handleOpenPaymentModal(item)}
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow transition"
                                >
                                  {item.status === 'PARTIAL' ? 'إكمال السداد' : 'تسجيل السداد'}
                                </button>
                                <a
                                  href={getWhatsAppLink(currentCustomer, item)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition"
                                  title="تذكير عبر الواتساب"
                                >
                                  <MessageSquare className="w-4 h-4" />
                                </a>
                              </div>
                            ) : (
                              <button
                                onClick={() => {
                                  const plan = plans.find((p) => p.id === item.planId);
                                  if (plan && currentCustomer) {
                                    setActiveReceipt({
                                      item,
                                      receiptNo: item.receiptNo || 'REC-XXXX',
                                      customer: currentCustomer,
                                      plan,
                                      paidAmountToday: item.paidAmount || item.amount,
                                      rolloverAmount: 0,
                                    });
                                  }
                                }}
                                className="text-xs text-blue-600 font-bold hover:underline flex items-center justify-center gap-1"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>طباعة الإيصال</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
        );
      })()
      ) : (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-500">
          برجاء اختيار عميل من القائمة أعلاه لاستعراض الأقساط والتحصيل.
        </div>
      )}

      {/* Payment Confirmation Modal */}
      {paymentItem && currentCustomer && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Receipt className="w-5 h-5 text-emerald-600" />
                <span>تسجيل سداد قسط شهري</span>
              </h3>
              <button
                onClick={() => setPaymentItem(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 bg-slate-50 p-4 rounded-xl text-sm border border-slate-200/60">
              <div className="flex justify-between">
                <span className="text-slate-500">اسم العميل:</span>
                <span className="font-bold text-slate-900">{currentCustomer.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">رقم القسط:</span>
                <span className="font-bold text-slate-900">قسط شهر ({paymentItem.installmentNumber})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">تاريخ الاستحقاق:</span>
                <span className="font-bold text-slate-900">{paymentItem.dueDate}</span>
              </div>
              <div className="flex justify-between text-base border-t border-slate-200 pt-2">
                <span className="font-bold text-slate-800">إجمالي مبلغ القسط المستحق:</span>
                <span className="font-black text-slate-900 dir-ltr">{formatCurrency(paymentItem.amount - (paymentItem.paidAmount || 0))}</span>
              </div>
            </div>

            {/* Payment Type Selection (Full vs Partial) */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-700">خيار السداد:</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPaymentType('FULL');
                    setCustomPaidAmount(paymentItem.amount - (paymentItem.paidAmount || 0));
                  }}
                  className={`p-3 rounded-xl border text-xs font-bold transition flex flex-col items-center justify-center gap-1 ${
                    paymentType === 'FULL'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span>سداد كامل القسط</span>
                  <span className="font-extrabold dir-ltr text-sm">{formatCurrency(paymentItem.amount - (paymentItem.paidAmount || 0))}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPaymentType('PARTIAL');
                    if (!customPaidAmount || customPaidAmount === paymentItem.amount - (paymentItem.paidAmount || 0)) {
                      setCustomPaidAmount(Math.round((paymentItem.amount - (paymentItem.paidAmount || 0)) / 2));
                    }
                  }}
                  className={`p-3 rounded-xl border text-xs font-bold transition flex flex-col items-center justify-center gap-1 ${
                    paymentType === 'PARTIAL'
                      ? 'bg-blue-50 border-blue-500 text-blue-800 shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span>سداد جزء من القسط</span>
                  <span className="font-medium text-[11px] text-slate-500">(سداد جزئي وتحديد المبلغ)</span>
                </button>
              </div>

              {/* If Partial Payment Selected */}
              {paymentType === 'PARTIAL' && (
                <div className="bg-blue-50/60 p-4 rounded-xl border border-blue-200 space-y-3 animate-in fade-in duration-150">
                  <div>
                    <label className="block text-xs font-extrabold text-blue-900 mb-1">
                      المبلغ المدفوع الآن بالجنيه (ج.م):
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={paymentItem.amount - (paymentItem.paidAmount || 0)}
                      value={customPaidAmount}
                      onChange={(e) => {
                        const val = e.target.value === '' ? '' : Number(e.target.value);
                        setCustomPaidAmount(val);
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-blue-300 text-base font-black text-blue-900 bg-white focus:ring-2 focus:ring-blue-500 text-right dir-ltr"
                      placeholder="أدخل المبلغ المسدد..."
                    />
                  </div>

                  {/* Calculated breakdown */}
                  {typeof customPaidAmount === 'number' && customPaidAmount > 0 && (
                    <div className="space-y-1.5 text-xs border-t border-blue-200/80 pt-2">
                      <div className="flex justify-between text-slate-700">
                        <span>المبلغ المدفوع اليوم:</span>
                        <span className="font-bold text-emerald-700 dir-ltr">{formatCurrency(customPaidAmount)}</span>
                      </div>
                      <div className="flex justify-between text-slate-700">
                        <span>المتبقي غير المسدد من هذا القسط:</span>
                        <span className="font-bold text-red-600 dir-ltr">
                          {formatCurrency(Math.max(0, paymentItem.amount - (paymentItem.paidAmount || 0) - customPaidAmount))}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Rollover Toggle Checkbox */}
                  <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={rolloverNext}
                      onChange={(e) => setRolloverNext(e.target.checked)}
                      className="mt-0.5 rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                    />
                    <span className="text-xs font-semibold text-blue-950 leading-snug">
                      ترحيل المبلغ المتبقي تلقائياً وإضافته على قسط الشهر التالي (الشهر القادم)
                    </span>
                  </label>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات أو طريقة التحصيل (اختياري)</label>
              <input
                type="text"
                placeholder="مثال: سداد نقدي بالخزينة / محفظة فودافون كاش"
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setPaymentItem(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
              >
                إلغاء
              </button>
              <button
                onClick={handleConfirmPayment}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold shadow-md shadow-emerald-900/20"
              >
                تأكيد السداد وإصدار الإيصال
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Receipt Popup Modal */}
      {activeReceipt && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-6 animate-in zoom-in-95 duration-200">
            {/* Printable Receipt Box */}
            <div id="printable-receipt" className="p-6 border-2 border-slate-800 rounded-xl bg-amber-50/20 space-y-4 font-sans text-right">
              {/* Receipt Header */}
              <div className="flex items-center justify-between border-b-2 border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Building2 className="w-6 h-6 text-emerald-700" />
                  <div>
                    <h2 className="text-lg font-black text-slate-900">شركة تيسير لخدمات التقسيط</h2>
                    <p className="text-[10px] text-slate-500">إيصال تحصيل قسط رسمي معتمد</p>
                  </div>
                </div>
                <div className="text-left">
                  <div className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-md">
                    {activeReceipt.receiptNo}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1">{activeReceipt.item.paidDate || todayStr}</div>
                </div>
              </div>

              {/* Receipt Details Table */}
              <div className="space-y-2 text-xs text-slate-800">
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="font-semibold text-slate-500">اسم العميل:</span>
                  <span className="font-bold text-slate-900">{activeReceipt.customer.name}</span>
                </div>

                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="font-semibold text-slate-500">السلعة الممولة:</span>
                  <span className="font-bold text-slate-900">{activeReceipt.plan.productName}</span>
                </div>

                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="font-semibold text-slate-500">بيان القسط:</span>
                  <span className="font-bold text-slate-900">
                    قسط شهر ({activeReceipt.item.installmentNumber}) المستحق في {activeReceipt.item.dueDate}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="font-semibold text-slate-500">نوع السداد:</span>
                  <span className="font-bold text-emerald-800">
                    {activeReceipt.item.status === 'PAID' ? 'سداد كامل القسط' : 'سداد جزئي لقسط الشهر'}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-slate-200 text-sm">
                  <span className="font-bold text-slate-900">المبلغ المحصل اليوم:</span>
                  <span className="font-black text-emerald-700 text-base dir-ltr">
                    {formatCurrency(activeReceipt.paidAmountToday)}
                  </span>
                </div>

                {activeReceipt.rolloverAmount > 0 && (
                  <div className="p-3 bg-amber-100/70 border border-amber-300 rounded-lg text-amber-950 text-xs font-bold space-y-1">
                    <div className="flex justify-between items-center">
                      <span>🔄 المبلغ المتبقي المرحل للشهر القادم:</span>
                      <span className="text-red-700 text-sm dir-ltr">{formatCurrency(activeReceipt.rolloverAmount)}</span>
                    </div>
                    <div className="text-[10px] text-amber-900 font-normal">
                      تمت إضافة هذا المتبقي تلقائياً على قيمة قسط الشهر التالي للعميل.
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-dashed border-slate-300 flex justify-between items-center text-[11px] text-slate-500">
                <div>توقيع وتختم المستلم: ....................</div>
                <div>تعتبر هذه النسخة إيصالاً إلكترونياً معتمداً</div>
              </div>
            </div>

            {/* Modal Control Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                onClick={() => window.print()}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة الإيصال</span>
              </button>

              <button
                onClick={() => setActiveReceipt(null)}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
              >
                إغلاق ونقل للقائمة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
