import React, { useState } from 'react';
import {
  Calculator,
  Calendar,
  CheckCircle2,
  UserPlus,
  DollarSign,
  Info,
  TrendingUp,
} from 'lucide-react';
import { formatCurrency } from '../lib/formatters';
import { addMonthsToDate } from '../services/storage';

interface PrePurchaseCalculatorViewProps {
  onTransferToRegister: (data: {
    principalAmount: number;
    interestRatePercent: number;
    durationMonths: number;
  }) => void;
}

export const PrePurchaseCalculatorView: React.FC<PrePurchaseCalculatorViewProps> = ({
  onTransferToRegister,
}) => {
  const [price, setPrice] = useState<number | ''>(25000);
  const [interestRate, setInterestRate] = useState<number | ''>(20);
  const [months, setMonths] = useState<number>(12);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);

  const p = Number(price) || 0;
  const r = Number(interestRate) || 0;
  const m = Number(months) || 1;

  const interestAmount = Math.round(p * (r / 100));
  const totalAmount = p + interestAmount;
  const monthlyInstallment = Math.round(totalAmount / Math.max(1, m));

  const schedulePreview = Array.from({ length: Math.min(24, Math.max(1, m)) }).map((_, idx) => {
    return {
      monthNo: idx + 1,
      dueDate: addMonthsToDate(startDate, idx),
      amount: monthlyInstallment,
    };
  });

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Calculator className="w-6 h-6 text-emerald-600" />
            <span>حاسبة التقسيط والفوائد الفورية (قبل الشراء)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            احتساب الفايدة والقسط الشهري للعملاء المحتملين قبل الشراء ومعاينة جدول الاستحقاق.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Left Inputs Card */}
        <div className="md:col-span-6 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-5">
          <h3 className="font-bold text-slate-900 text-base border-b border-slate-100 pb-3">
            مدخلات عملية الشراء
          </h3>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">سعر السلعة / أصل المبلغ (ج.م) *</label>
            <input
              type="number"
              min="100"
              value={price}
              onChange={(e) => setPrice(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">نسبة الفائدة المسعرة (%) *</label>
            <input
              type="number"
              min="0"
              max="200"
              step="0.5"
              value={interestRate}
              onChange={(e) => setInterestRate(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-emerald-600 focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">عدد شهور التقسيط *</label>
            <select
              value={months}
              onChange={(e) => setMonths(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500"
            >
              <option value={3}>3 شهور</option>
              <option value={6}>6 شهور</option>
              <option value={10}>10 شهور</option>
              <option value={12}>12 شهر (سنة)</option>
              <option value={18}>18 شهر</option>
              <option value={24}>24 شهر (سنتان)</option>
              <option value={36}>36 شهر (3 سنوات)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">بداية تاريخ القسط الأول</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-800"
            />
          </div>

          <button
            onClick={() =>
              onTransferToRegister({
                principalAmount: p,
                interestRatePercent: r,
                durationMonths: m,
              })
            }
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-3 rounded-xl shadow transition flex items-center justify-center gap-2 text-sm"
          >
            <UserPlus className="w-4 h-4" />
            <span>تحويل إلى صفحة التسجيل والإنشاء الفوري</span>
          </button>
        </div>

        {/* Right Output Calculations */}
        <div className="md:col-span-6 space-y-6">
          <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl border border-slate-800 space-y-4">
            <h3 className="text-base font-bold border-b border-slate-800 pb-2">نتائج الحسبة الفورية</h3>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>أصل سعر السلعة:</span>
                <span className="font-bold text-white dir-ltr">{formatCurrency(p)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>ربح الفائدة ({r}%):</span>
                <span className="font-bold text-emerald-400 dir-ltr">+{formatCurrency(interestAmount)}</span>
              </div>
              <div className="flex justify-between text-white font-bold pt-2 border-t border-slate-800">
                <span>إجمالي المبلغ المطلوب:</span>
                <span className="font-black text-xl dir-ltr">{formatCurrency(totalAmount)}</span>
              </div>
            </div>

            <div className="bg-gradient-to-tr from-emerald-950 to-slate-800 border border-emerald-500/40 p-4 rounded-xl text-center my-2">
              <div className="text-xs text-emerald-300 font-semibold mb-1">القسط الشهري المطلوب</div>
              <div className="text-3xl font-black text-emerald-400 dir-ltr">{formatCurrency(monthlyInstallment)}</div>
              <div className="text-[11px] text-slate-300 mt-1">شهرياً لمدة {m} شهر</div>
            </div>
          </div>

          {/* Schedule Breakdown */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-3">
            <h4 className="text-xs font-bold text-slate-800">جدول تاريخ أول الأقساط متوقع</h4>
            <div className="max-h-52 overflow-y-auto pr-1 divide-y divide-slate-100 text-xs">
              {schedulePreview.map((item) => (
                <div key={item.monthNo} className="py-2 flex justify-between items-center">
                  <span className="font-semibold text-slate-700">قسط شهر {item.monthNo}</span>
                  <span className="text-slate-500">{item.dueDate}</span>
                  <span className="font-bold text-slate-900 dir-ltr">{formatCurrency(item.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
