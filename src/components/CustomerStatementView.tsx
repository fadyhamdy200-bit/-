import React, { useState } from 'react';
import {
  FileText,
  Search,
  Printer,
  Phone,
  User,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building2,
  ArrowDownLeft,
  ShieldAlert,
} from 'lucide-react';
import { Customer, InstallmentPlan, InstallmentItem } from '../types';
import { formatCurrency, formatDateArabic } from '../lib/formatters';
import { calculateCustomerCommitment } from '../lib/customerStatus';
import { CustomerContactActions } from './CustomerContactActions';

interface CustomerStatementViewProps {
  customers: Customer[];
  plans: InstallmentPlan[];
  installments: InstallmentItem[];
  initialCustomerId?: string;
}

export const CustomerStatementView: React.FC<CustomerStatementViewProps> = ({
  customers,
  plans,
  installments,
  initialCustomerId,
}) => {
  const [selectedCustId, setSelectedCustId] = useState<string>(initialCustomerId || (customers[0]?.id || ''));
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const filteredCustomers = customers.filter((c) => {
    const q = searchQuery.toLowerCase();
    return c.name.toLowerCase().includes(q) || c.phone.includes(q) || c.nationalId.includes(q);
  });

  const currentCustomer = customers.find((c) => c.id === selectedCustId) || filteredCustomers[0];

  const custPlans = currentCustomer ? plans.filter((p) => p.customerId === currentCustomer.id) : [];
  const custInstallments = currentCustomer ? installments.filter((i) => i.customerId === currentCustomer.id) : [];

  const totalPrincipal = custPlans.reduce((acc, p) => acc + p.principalAmount, 0);
  const totalInterest = custPlans.reduce((acc, p) => acc + p.interestAmount, 0);
  const totalAmountExpected = custPlans.reduce((acc, p) => acc + p.totalAmount, 0);

  const totalPaid = custInstallments.reduce(
    (acc, i) => acc + (i.paidAmount || (i.status === 'PAID' ? i.amount : 0)),
    0
  );
  const remainingBalance = Math.max(0, totalAmountExpected - totalPaid);

  const overdueCount = custInstallments.filter((i) => i.status === 'OVERDUE').length;

  return (
    <div className="space-y-8 pb-12">
      {/* Header & Customer Filter */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <FileText className="w-6 h-6 text-emerald-600" />
              <span>كشف حساب تفصيلي للعميل</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              استعراض شامل لجميع عمليات التقسيط السابقة، الأقساط المسددة والمتبقية، وإصدار تقرير كشف حساب.
            </p>
          </div>

          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shadow"
          >
            <Printer className="w-4 h-4" />
            <span>طباعة كشف الحساب المعتمد</span>
          </button>
        </div>

        {/* Customer Search & Select Box */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-2 border-t border-slate-100">
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
            <input
              type="text"
              placeholder="ابحث عن عميل باسمه أو هاتفه..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pr-10 pl-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="sm:col-span-7">
            <select
              value={selectedCustId}
              onChange={(e) => setSelectedCustId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500"
            >
              {filteredCustomers.map((c) => {
                const commit = calculateCustomerCommitment(c.id, installments);
                return (
                  <option key={c.id} value={c.id}>
                    {c.name} - ({c.phone}) - [{commit.statusLabel}]
                  </option>
                );
              })}
            </select>
          </div>
        </div>
      </div>

      {currentCustomer ? (
        (() => {
          const commitment = calculateCustomerCommitment(currentCustomer.id, installments);

          return (
            <div id="printable-statement" className="space-y-6">
              {/* Printable Formal Header */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-slate-900 text-emerald-400 rounded-xl">
                      <Building2 className="w-7 h-7" />
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-slate-900">شركة تيسير لإدارة تقسيط المبيعات</h3>
                      <p className="text-xs text-slate-500">تقرير كشف حساب عميل شامل وتفصيلي</p>
                    </div>
                  </div>

                  <div className="text-left text-xs text-slate-500 flex flex-col items-end gap-1">
                    <div>تاريخ التقرير: <span className="font-bold text-slate-900">{new Date().toISOString().split('T')[0]}</span></div>
                    {/* Commitment Status Badge */}
                    <div className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border text-xs font-black ${commitment.badgeBg} ${commitment.badgeText} ${commitment.badgeBorder}`}>
                      {commitment.status === 'COMMITTED' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                      {commitment.status === 'OVERDUE' && <Clock className="w-4 h-4 text-amber-600" />}
                      {commitment.status === 'CRITICAL' && <ShieldAlert className="w-4 h-4 text-red-600" />}
                      <span>{commitment.statusLabel}</span>
                    </div>
                  </div>
                </div>

                {/* Direct Action Contact Buttons Bar */}
                <div className="bg-slate-900 p-4 rounded-xl text-white flex flex-wrap items-center justify-between gap-4 shadow-sm">
                  <div>
                    <span className="text-xs text-slate-300 font-semibold block">إجراءات التواصل السريع مع العميل:</span>
                    <span className="text-sm font-bold text-emerald-400">{commitment.summaryText}</span>
                  </div>
                  <CustomerContactActions
                    customer={currentCustomer}
                    overdueMonths={commitment.overdueMonthsCount}
                    overdueAmount={commitment.totalOverdueAmount}
                  />
                </div>

                {/* Customer Personal Info Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm bg-slate-50 p-4 rounded-xl border border-slate-200/60">
                  <div>
                    <span className="text-xs text-slate-500 block">اسم العميل الثلاثي/الرباعي:</span>
                    <span className="font-extrabold text-slate-900 text-base">{currentCustomer.name}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">رقم القومي:</span>
                    <span className="font-bold text-slate-900 dir-ltr text-right">{currentCustomer.nationalId}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">رقم الهاتف:</span>
                    <span className="font-bold text-slate-900 dir-ltr text-right">{currentCustomer.phone}</span>
                  </div>
                  <div className="md:col-span-2">
                    <span className="text-xs text-slate-500 block">العنوان التفصيلي:</span>
                    <span className="font-semibold text-slate-800">{currentCustomer.address || 'غير مدخل'}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">بيانات الضامن:</span>
                    <span className="font-semibold text-slate-800">
                      {currentCustomer.guarantorName ? `${currentCustomer.guarantorName} (${currentCustomer.guarantorPhone || ''})` : 'لا يوجد ضامن مسجل'}
                    </span>
                  </div>
                </div>

            {/* Guarantor ID Cards Display Section */}
            {(currentCustomer.guarantorIdFront || currentCustomer.guarantorIdBack || currentCustomer.guarantorNationalId) && (
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <span className="text-xs font-bold text-slate-900">صورة بطاقة الرقم القومي والبيانات المسجلة للضامن:</span>
                  {currentCustomer.guarantorNationalId && (
                    <span className="text-xs text-slate-700 bg-white px-3 py-1 rounded-lg border border-slate-200 font-mono">
                      الرقم القومي للضامن: <strong>{currentCustomer.guarantorNationalId}</strong>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {currentCustomer.guarantorIdFront && (
                    <div className="space-y-1">
                      <span className="text-[11px] text-slate-600 font-bold block">وجه البطاقة</span>
                      <div
                        onClick={() => setPreviewImage(currentCustomer.guarantorIdFront!)}
                        className="h-28 rounded-xl overflow-hidden border border-slate-300 bg-slate-900 cursor-pointer hover:opacity-90 transition relative group shadow-sm"
                      >
                        <img src={currentCustomer.guarantorIdFront} alt="وجه البطاقة" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-[11px] font-bold">
                          اضغط للتكبير 🔍
                        </div>
                      </div>
                    </div>
                  )}

                  {currentCustomer.guarantorIdBack && (
                    <div className="space-y-1">
                      <span className="text-[11px] text-slate-600 font-bold block">ظهر البطاقة</span>
                      <div
                        onClick={() => setPreviewImage(currentCustomer.guarantorIdBack!)}
                        className="h-28 rounded-xl overflow-hidden border border-slate-300 bg-slate-900 cursor-pointer hover:opacity-90 transition relative group shadow-sm"
                      >
                        <img src={currentCustomer.guarantorIdBack} alt="ظهر البطاقة" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-[11px] font-bold">
                          اضغط للتكبير 🔍
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Summary Metrics Banner */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-slate-100 p-4 rounded-xl text-center">
                <div className="text-xs text-slate-500 font-semibold mb-1">إجمالي التمويل الأساسي</div>
                <div className="text-base font-black text-slate-900 dir-ltr">{formatCurrency(totalPrincipal)}</div>
              </div>
              <div className="bg-slate-100 p-4 rounded-xl text-center">
                <div className="text-xs text-slate-500 font-semibold mb-1">إجمالي الأرباح/الفوائد</div>
                <div className="text-base font-black text-emerald-700 dir-ltr">+{formatCurrency(totalInterest)}</div>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl text-center">
                <div className="text-xs text-emerald-800 font-semibold mb-1">المبالغ المسددة فعلياً</div>
                <div className="text-lg font-black text-emerald-700 dir-ltr">{formatCurrency(totalPaid)}</div>
              </div>
              <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl text-center">
                <div className="text-xs text-amber-800 font-semibold mb-1">الرصيد المتبقي ذمته</div>
                <div className="text-lg font-black text-amber-700 dir-ltr">{formatCurrency(remainingBalance)}</div>
              </div>
            </div>
          </div>

          {/* Detailed Plans & Installment Log */}
          <div className="space-y-6">
            {custPlans.map((plan) => {
              const planItems = custInstallments.filter((i) => i.planId === plan.id);
              const planPaid = planItems.filter((i) => i.status === 'PAID').reduce((acc, i) => acc + (i.paidAmount || i.amount), 0);
              const planRem = plan.totalAmount - planPaid;

              return (
                <div key={plan.id} className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                  <div className="p-5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h4 className="font-extrabold text-base text-white">{plan.productName}</h4>
                      <p className="text-xs text-slate-300 mt-0.5">
                        التمويل: {formatCurrency(plan.principalAmount)} | الفائدة: {plan.interestRatePercent}% ({formatCurrency(plan.interestAmount)}) | إجمالي المستحق: {formatCurrency(plan.totalAmount)}
                      </p>
                    </div>
                    <div className="text-left text-xs">
                      <div>المسدد: <span className="font-bold text-emerald-400 dir-ltr">{formatCurrency(planPaid)}</span></div>
                      <div>المتبقي: <span className="font-bold text-amber-400 dir-ltr">{formatCurrency(planRem)}</span></div>
                    </div>
                  </div>

                  {/* Installment Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-sm">
                      <thead className="bg-slate-100 text-slate-700 text-xs font-bold border-b border-slate-200">
                        <tr>
                          <th className="py-3 px-4">م</th>
                          <th className="py-3 px-4">تاريخ الاستحقاق</th>
                          <th className="py-3 px-4">مبلغ القسط</th>
                          <th className="py-3 px-4">الحالة</th>
                          <th className="py-3 px-4">تاريخ السداد الفعلي</th>
                          <th className="py-3 px-4">رقم الإيصال</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {planItems.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50 transition">
                            <td className="py-3 px-4 font-bold text-slate-900">
                              قسط {item.installmentNumber}
                            </td>
                            <td className="py-3 px-4 font-semibold text-slate-700 dir-ltr text-right">
                              {item.dueDate}
                            </td>
                            <td className="py-3 px-4 font-bold text-slate-900 dir-ltr text-right">
                              {formatCurrency(item.amount)}
                            </td>
                            <td className="py-3 px-4">
                              {item.status === 'PAID' ? (
                                <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2 py-0.5 rounded-full">
                                  تم السداد
                                </span>
                              ) : item.status === 'PARTIAL' ? (
                                <span className="bg-blue-100 text-blue-800 text-[11px] font-bold px-2 py-0.5 rounded-full">
                                  سداد جزئي ({formatCurrency(item.paidAmount || 0)})
                                </span>
                              ) : item.status === 'OVERDUE' ? (
                                <span className="bg-red-100 text-red-800 text-[11px] font-bold px-2 py-0.5 rounded-full">
                                  متأخر
                                </span>
                              ) : (
                                <span className="bg-amber-100 text-amber-800 text-[11px] font-bold px-2 py-0.5 rounded-full">
                                  قيد الانتظار
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-slate-600">
                              {item.paidDate ? formatDateArabic(item.paidDate) : '—'}
                            </td>
                            <td className="py-3 px-4 font-bold text-emerald-700">
                              {item.receiptNo || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        );
      })()
      ) : (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-500">
          برجاء اختيار عميل لعرض كشف حسابه.
        </div>
      )}

      {/* Lightbox Modal for Guarantor ID Photo Inspection */}
      {previewImage && (
        <div
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 cursor-pointer"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-3xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl p-3 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2 px-2">
              <span className="text-xs font-bold text-slate-900">معاينة صورة بطاقة الرقم القومي للضامن</span>
              <button
                onClick={() => setPreviewImage(null)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg px-3 py-1 text-xs font-bold transition"
              >
                إغلاق (✕)
              </button>
            </div>
            <div className="flex items-center justify-center bg-slate-950 rounded-xl overflow-hidden max-h-[80vh]">
              <img src={previewImage} alt="بطاقة الضامن" className="max-h-[75vh] w-auto object-contain" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
