import React, { useState } from 'react';
import {
  TrendingUp,
  Calendar,
  DollarSign,
  Filter,
  BarChart3,
  CheckCircle2,
  PieChart,
  Layers,
} from 'lucide-react';
import { ProfitFilter, Customer } from '../types';
import { storage } from '../services/storage';
import { formatCurrency, formatDateArabic } from '../lib/formatters';

interface CompanyProfitsViewProps {
  customers: Customer[];
}

export const CompanyProfitsView: React.FC<CompanyProfitsViewProps> = ({ customers }) => {
  const [filterPeriod, setFilterPeriod] = useState<ProfitFilter['period']>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const analytics = storage.getProfitAnalytics({
    period: filterPeriod,
    startDate: filterPeriod === 'custom' ? startDate : undefined,
    endDate: filterPeriod === 'custom' ? endDate : undefined,
  });

  return (
    <div className="space-y-8 pb-12">
      {/* Header & Date Range Filter Toolbar */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-emerald-600" />
              <span>تقرير أرباح الشركة والفوائد المحصلة</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              حساب صافي الأرباح الناتجة عن الفوائد من الأقساط المحصلة وتحديد الأرباح لكل فترة زمنية.
            </p>
          </div>

          {/* Period Selector Tabs */}
          <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setFilterPeriod('all')}
              className={`px-3 py-1.5 rounded-lg transition ${
                filterPeriod === 'all' ? 'bg-white text-slate-900 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              كل الأوقات
            </button>
            <button
              onClick={() => setFilterPeriod('today')}
              className={`px-3 py-1.5 rounded-lg transition ${
                filterPeriod === 'today' ? 'bg-white text-slate-900 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              أرباح اليوم
            </button>
            <button
              onClick={() => setFilterPeriod('this_month')}
              className={`px-3 py-1.5 rounded-lg transition ${
                filterPeriod === 'this_month' ? 'bg-white text-slate-900 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              الشهر الحالي
            </button>
            <button
              onClick={() => setFilterPeriod('this_year')}
              className={`px-3 py-1.5 rounded-lg transition ${
                filterPeriod === 'this_year' ? 'bg-white text-slate-900 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              السنة الحالية
            </button>
            <button
              onClick={() => setFilterPeriod('custom')}
              className={`px-3 py-1.5 rounded-lg transition ${
                filterPeriod === 'custom' ? 'bg-emerald-600 text-white shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              فترة مخصصة
            </button>
          </div>
        </div>

        {/* Custom Range Picker */}
        {filterPeriod === 'custom' && (
          <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-slate-100 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-700">من تاريخ:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-900"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-700">إلى تاريخ:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-900"
              />
            </div>
          </div>
        )}
      </div>

      {/* Analytics Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-gradient-to-tr from-emerald-900 to-teal-900 text-white p-5 rounded-2xl shadow-md border border-emerald-800/80">
          <div className="text-xs text-emerald-200 font-semibold mb-1">الأرباح الفعلية المحصلة (الفائدة)</div>
          <div className="text-3xl font-black text-white dir-ltr text-right">
            {formatCurrency(analytics.earnedProfit)}
          </div>
          <p className="text-[11px] text-emerald-200/80 mt-2">
            تمت جبيتها من {analytics.countPaidInstallments} قسط مسدد بالفترة
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-xs text-slate-500 font-semibold mb-1">الأرباح المؤجلة (الأقساط المتبقية)</div>
          <div className="text-2xl font-black text-slate-900 dir-ltr text-right">
            {formatCurrency(analytics.pendingProfit)}
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            فوائد سيتم تحصيلها مع سداد باقي الأقساط
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-xs text-slate-500 font-semibold mb-1">إجمالي أرباح المحفظة الكلية</div>
          <div className="text-2xl font-black text-emerald-600 dir-ltr text-right">
            {formatCurrency(analytics.totalExpectedProfit)}
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            مجموع أرباح الفائدة لجميع العقود
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-xs text-slate-500 font-semibold mb-1">إجمالي المبالغ المحصلة بالفترة</div>
          <div className="text-2xl font-black text-slate-900 dir-ltr text-right">
            {formatCurrency(analytics.totalCollectedVolume)}
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            شاملة أصل الدين والفوائد المحصلة
          </p>
        </div>
      </div>

      {/* Per-Transaction Profit Breakdown Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-slate-900 text-base">جدول أرباح الفائدة لكل عملية تقسيط على حدة</h3>
            <p className="text-xs text-slate-500 mt-0.5">تفاصيل أرباح كل عملية تمويل ومقدار الفائدة المحصلة منها</p>
          </div>
          <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
            {analytics.planBreakdown.length} عملية تمويل
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-slate-100 text-slate-700 text-xs font-bold border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">اسم العميل والسلعة</th>
                <th className="py-3.5 px-4">أصل المبلغ</th>
                <th className="py-3.5 px-4">نسبة الفايدة %</th>
                <th className="py-3.5 px-4">إجمالي ربح العملية</th>
                <th className="py-3.5 px-4">الربح المحصل حتى الآن</th>
                <th className="py-3.5 px-4">الربح المتبقي</th>
                <th className="py-3.5 px-4 text-center">نسبة تحصيل الأرباح</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analytics.planBreakdown.map((item) => {
                const cust = customers.find((c) => c.id === item.plan.customerId);
                const remInterest = item.totalInterest - item.earnedInterest;
                const percentEarned = Math.round((item.earnedInterest / Math.max(1, item.totalInterest)) * 100);

                return (
                  <tr key={item.plan.id} className="hover:bg-slate-50 transition">
                    <td className="py-4 px-4 font-bold text-slate-900">
                      <div>{cust?.name || 'عميل'}</div>
                      <div className="text-xs text-slate-500 font-normal">{item.plan.productName}</div>
                    </td>
                    <td className="py-4 px-4 font-semibold text-slate-700 dir-ltr text-right">
                      {formatCurrency(item.plan.principalAmount)}
                    </td>
                    <td className="py-4 px-4 font-bold text-slate-800">
                      {item.plan.interestRatePercent}%
                    </td>
                    <td className="py-4 px-4 font-black text-emerald-600 dir-ltr text-right">
                      {formatCurrency(item.totalInterest)}
                    </td>
                    <td className="py-4 px-4 font-extrabold text-emerald-700 dir-ltr text-right">
                      {formatCurrency(item.earnedInterest)}
                    </td>
                    <td className="py-4 px-4 font-semibold text-slate-500 dir-ltr text-right">
                      {formatCurrency(remInterest)}
                    </td>
                    <td className="py-4 px-4 text-center">
                      <div className="w-28 mx-auto space-y-1">
                        <div className="flex justify-between text-[10px] font-bold text-slate-600">
                          <span>{percentEarned}%</span>
                          <span>{item.paidInstallmentsCount}/{item.plan.durationMonths} قسط</span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full transition-all"
                            style={{ width: `${percentEarned}%` }}
                          />
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
