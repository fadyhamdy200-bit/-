import React from 'react';
import {
  Wallet,
  TrendingUp,
  Users,
  AlertTriangle,
  Clock,
  PlusCircle,
  Receipt,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronLeft,
  ShieldAlert,
  Bot,
} from 'lucide-react';
import { Customer, InstallmentPlan, InstallmentItem, TreasuryTransaction, CompanyTreasury } from '../types';
import { formatCurrency, formatDateArabic } from '../lib/formatters';
import { calculateCustomerCommitment } from '../lib/customerStatus';
import { CustomerContactActions } from './CustomerContactActions';

interface DashboardViewProps {
  treasury: CompanyTreasury;
  customers: Customer[];
  plans: InstallmentPlan[];
  installments: InstallmentItem[];
  transactions: TreasuryTransaction[];
  setActiveTab: (tab: string) => void;
  onSelectCustomerForCollection?: (customerId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  treasury,
  customers,
  plans,
  installments,
  transactions,
  setActiveTab,
  onSelectCustomerForCollection,
}) => {
  // Financial metrics calculations
  const totalPrincipalFinanced = plans.reduce((acc, p) => acc + p.principalAmount, 0);
  const totalInterestExpected = plans.reduce((acc, p) => acc + p.interestAmount, 0);
  const totalTotalExpected = plans.reduce((acc, p) => acc + p.totalAmount, 0);

  const paidInstallments = installments.filter((i) => i.status === 'PAID');
  const totalCollectedAmount = paidInstallments.reduce((acc, i) => acc + (i.paidAmount || i.amount), 0);
  const totalEarnedProfit = paidInstallments.reduce((acc, i) => acc + i.interestPortion, 0);

  const remainingToCollect = totalTotalExpected - totalCollectedAmount;

  // Alerts
  const overdueInstallments = installments.filter((i) => i.status === 'OVERDUE');
  const todayStr = new Date().toISOString().split('T')[0];
  const dueSoonInstallments = installments.filter((i) => {
    if (i.status !== 'PENDING') return false;
    const diffDays = (new Date(i.dueDate).getTime() - new Date(todayStr).getTime()) / (1000 * 3600 * 24);
    return diffDays >= 0 && diffDays <= 7;
  });

  return (
    <div className="space-y-8 pb-12">
      {/* Welcome Banner & Quick Action Buttons */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-teal-900 rounded-2xl p-6 text-white shadow-xl border border-slate-800 flex flex-wrap items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl font-black text-white mb-1">لوحة متابعة تحصيل الأقساط والأرباح</h2>
          <p className="text-sm text-slate-300">
            رأس المال المسجل: <span className="font-bold text-emerald-400 dir-ltr">{formatCurrency(treasury.initialCapital)}</span> | إجمالي العملاء: <span className="font-bold text-white">{customers.length} عملاء</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setActiveTab('register')}
            className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-4 py-2.5 rounded-xl transition shadow-lg shadow-emerald-950/40"
          >
            <PlusCircle className="w-5 h-5" />
            <span>تسجيل قسط جديد</span>
          </button>
          <button
            onClick={() => setActiveTab('collection')}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white font-medium px-4 py-2.5 rounded-xl border border-slate-700 transition"
          >
            <Receipt className="w-5 h-5 text-emerald-400" />
            <span>تحصيل قسط شهري</span>
          </button>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Metric 1: Available Cash Balance */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500">الرصيد المتاح الخزينة</span>
            <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mb-1 dir-ltr text-right">
            {formatCurrency(treasury.currentCashBalance)}
          </div>
          <p className="text-xs text-slate-500">
            جاهز للاستثمار أو التمويل الجديد
          </p>
        </div>

        {/* Metric 2: Total Financed Loans */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500">إجمالي المبالغ الممولة</span>
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mb-1 dir-ltr text-right">
            {formatCurrency(totalPrincipalFinanced)}
          </div>
          <p className="text-xs text-slate-500">
            أصل الدين الموزع على {plans.length} عمليات تقسيط
          </p>
        </div>

        {/* Metric 3: Total Earned Profit */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500">الأرباح المحصلة حتى الآن</span>
            <div className="p-2.5 bg-teal-50 text-teal-600 rounded-xl">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-600 mb-1 dir-ltr text-right">
            {formatCurrency(totalEarnedProfit)}
          </div>
          <p className="text-xs text-slate-500">
            من إجمالي أرباح متوقعة {formatCurrency(totalInterestExpected)}
          </p>
        </div>

        {/* Metric 4: Remaining Collections */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500">الأقساط المتبقية للتحصيل</span>
            <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mb-1 dir-ltr text-right">
            {formatCurrency(remainingToCollect)}
          </div>
          <p className="text-xs text-slate-500">
            شاملة أصل الدين والفائدة المتبقية
          </p>
        </div>
      </div>

      {/* Critical Alert Banners */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Overdue Alert Card */}
        <div className="bg-white rounded-2xl border border-red-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-red-600 font-bold">
              <ShieldAlert className="w-5 h-5" />
              <h3 className="text-base font-bold">الأقساط المتأخرة في السداد ({overdueInstallments.length})</h3>
            </div>
            <button
              onClick={() => setActiveTab('collection')}
              className="text-xs font-semibold text-red-600 hover:underline flex items-center gap-1"
            >
              <span>عرض الكل</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {overdueInstallments.length === 0 ? (
            <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-xl text-sm">
              لا توجد أي أقساط متأخرة حالياً! جميع العملاء ملتزمون.
            </div>
          ) : (
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {overdueInstallments.map((item) => {
                const cust = customers.find((c) => c.id === item.customerId);
                const plan = plans.find((p) => p.id === item.planId);
                const commit = cust ? calculateCustomerCommitment(cust.id, installments) : null;
                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-red-50/60 border border-red-100 flex flex-wrap items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{cust?.name || 'عميل'}</span>
                        {commit && (
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${commit.badgeBg} ${commit.badgeText}`}>
                            {commit.statusLabel}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {plan?.productName} - قسط شهر ({item.installmentNumber}) مستحق في {item.dueDate}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {cust && (
                        <CustomerContactActions
                          customer={cust}
                          overdueMonths={commit?.overdueMonthsCount || 0}
                          overdueAmount={commit?.totalOverdueAmount || 0}
                          compact={true}
                        />
                      )}
                      <div className="text-left">
                        <div className="font-bold text-red-600">{formatCurrency(item.amount)}</div>
                        <button
                          onClick={() => {
                            if (onSelectCustomerForCollection && cust) {
                              onSelectCustomerForCollection(cust.id);
                            }
                            setActiveTab('collection');
                          }}
                          className="text-xs bg-red-600 text-white font-medium px-2.5 py-1 rounded-lg hover:bg-red-700 transition mt-1"
                        >
                          تحصيل
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Due Soon Alert Card */}
        <div className="bg-white rounded-2xl border border-amber-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-amber-700 font-bold">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              <h3 className="text-base font-bold">أقساط مستحقة خلال 7 أيام ({dueSoonInstallments.length})</h3>
            </div>
            <button
              onClick={() => setActiveTab('collection')}
              className="text-xs font-semibold text-amber-700 hover:underline flex items-center gap-1"
            >
              <span>متابعة</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {dueSoonInstallments.length === 0 ? (
            <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-xl text-sm">
              لا توجد أقساط مستحقة التحصيل خلال الأيام السبعة القادمة.
            </div>
          ) : (
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {dueSoonInstallments.map((item) => {
                const cust = customers.find((c) => c.id === item.customerId);
                const plan = plans.find((p) => p.id === item.planId);
                const commit = cust ? calculateCustomerCommitment(cust.id, installments) : null;
                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/60 flex flex-wrap items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{cust?.name}</span>
                        {commit && (
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${commit.badgeBg} ${commit.badgeText}`}>
                            {commit.statusLabel}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {plan?.productName} - مستحق بتاريخ {item.dueDate}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {cust && (
                        <CustomerContactActions
                          customer={cust}
                          overdueMonths={commit?.overdueMonthsCount || 0}
                          overdueAmount={commit?.totalOverdueAmount || 0}
                          compact={true}
                        />
                      )}
                      <div className="text-left">
                        <div className="font-bold text-slate-900">{formatCurrency(item.amount)}</div>
                        <button
                          onClick={() => {
                            if (onSelectCustomerForCollection && cust) {
                              onSelectCustomerForCollection(cust.id);
                            }
                            setActiveTab('collection');
                          }}
                          className="text-xs bg-amber-600 text-white font-medium px-2.5 py-1 rounded-lg hover:bg-amber-700 transition mt-1"
                        >
                          تحصيل
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Treasury Transactions Activity Stream */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">آخر عمليات الخزينة والتحصيل</h3>
            <p className="text-xs text-slate-500">سجل حركة الصرف والتحصيل التلقائي</p>
          </div>
          <button
            onClick={() => setActiveTab('treasury')}
            className="text-xs font-semibold text-emerald-600 hover:underline flex items-center gap-1"
          >
            <span>كشف الخزينة الكامل</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {transactions.slice(0, 6).map((tx) => {
            const isIncome = tx.type === 'INSTALLMENT_COLLECTION' || tx.type === 'CAPITAL_INJECTION' || tx.type === 'INITIAL_CAPITAL';
            return (
              <div key={tx.id} className="py-3.5 flex items-center justify-between gap-4 text-sm">
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2 rounded-xl ${
                      isIncome ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                    }`}
                  >
                    {isIncome ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">{tx.description}</div>
                    <div className="text-xs text-slate-400">{formatDateArabic(tx.date)}</div>
                  </div>
                </div>

                <div className={`font-bold dir-ltr ${isIncome ? 'text-emerald-600' : 'text-red-600'}`}>
                  {isIncome ? '+' : '-'}{formatCurrency(tx.amount)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick AI Credit Tool Shortcut Banner */}
      <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-indigo-950 rounded-2xl p-6 text-white flex flex-wrap items-center justify-between gap-4 shadow-md">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-teal-500/20 rounded-2xl border border-teal-500/30 text-teal-300">
            <Bot className="w-8 h-8" />
          </div>
          <div>
            <h4 className="text-lg font-bold">مستشار الذكاء الاصطناعي الائتماني (AI Credit Rating)</h4>
            <p className="text-xs text-slate-300">
              تريد معرفة هل تمنح عميلاً قسطاً جديداً أم ترفض؟ استخدم الذكاء الاصطناعي لتحليل التزامه وسجله المالي.
            </p>
          </div>
        </div>
        <button
          onClick={() => setActiveTab('ai')}
          className="bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold px-5 py-2.5 rounded-xl transition shadow-lg text-sm"
        >
          فحص تقييم عميل بالذكاء الاصطناعي
        </button>
      </div>
    </div>
  );
};
