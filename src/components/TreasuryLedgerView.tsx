import React, { useState } from 'react';
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  PlusCircle,
  Building2,
  Receipt,
  RefreshCw,
  Plus,
  CheckCircle2,
  Calendar,
  User,
  CreditCard,
  Printer,
} from 'lucide-react';
import { CompanyTreasury, TreasuryTransaction } from '../types';
import { storage } from '../services/storage';
import { formatCurrency, formatDateArabic } from '../lib/formatters';

interface TreasuryLedgerViewProps {
  treasury: CompanyTreasury;
  transactions: TreasuryTransaction[];
  onTreasuryUpdated: () => void;
}

export const TreasuryLedgerView: React.FC<TreasuryLedgerViewProps> = ({
  treasury,
  transactions,
  onTreasuryUpdated,
}) => {
  const [editingCapital, setEditingCapital] = useState(false);
  const [newCapitalValue, setNewCapitalValue] = useState<number>(treasury.initialCapital);

  // Tab filter: ALL | OWNER | EXPENSE | INCOME
  const [filterTab, setFilterTab] = useState<'ALL' | 'OWNER' | 'EXPENSE' | 'INCOME'>('ALL');

  // Manual Deposit/Expense/Withdrawal State
  const [showAddTxModal, setShowAddTxModal] = useState(false);
  const [txType, setTxType] = useState<'CAPITAL_INJECTION' | 'EXPENSE' | 'OWNER_WITHDRAWAL'>('OWNER_WITHDRAWAL');
  const [txAmount, setTxAmount] = useState<number | ''>(5000);
  const [txDesc, setTxDesc] = useState('');

  // Summaries
  const totalOwnerWithdrawals = transactions
    .filter((t) => t.type === 'OWNER_WITHDRAWAL')
    .reduce((acc, t) => acc + t.amount, 0);

  const totalExpenses = transactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce((acc, t) => acc + t.amount, 0);

  const totalIncomes = transactions
    .filter((t) => t.type === 'INSTALLMENT_COLLECTION' || t.type === 'CAPITAL_INJECTION')
    .reduce((acc, t) => acc + t.amount, 0);

  // Filtered transactions list
  const filteredTxs = transactions.filter((tx) => {
    if (filterTab === 'OWNER') return tx.type === 'OWNER_WITHDRAWAL';
    if (filterTab === 'EXPENSE') return tx.type === 'EXPENSE';
    if (filterTab === 'INCOME')
      return tx.type === 'INSTALLMENT_COLLECTION' || tx.type === 'CAPITAL_INJECTION' || tx.type === 'INITIAL_CAPITAL';
    return true;
  });

  const handleSaveCapital = () => {
    if (newCapitalValue < 0) return;
    storage.updateInitialCapital(newCapitalValue);
    setEditingCapital(false);
    onTreasuryUpdated();
  };

  const handleAddManualTx = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(txAmount) || 0;
    if (amount <= 0) return;

    let defaultDesc = 'إيداع / تغذية رصيد الخزينة';
    if (txType === 'EXPENSE') defaultDesc = 'خصم مصروفات إدارية وتشغيلية';
    if (txType === 'OWNER_WITHDRAWAL') defaultDesc = 'مسحوبات شخصية لحساب صاحب الشركة';

    storage.addTreasuryTransaction({
      type: txType,
      amount,
      description: txDesc || defaultDesc,
    });

    setShowAddTxModal(false);
    setTxAmount(5000);
    setTxDesc('');
    onTreasuryUpdated();
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Wallet className="w-6 h-6 text-emerald-600" />
            <span>إدارة خزينة الشركة، المسحوبات والمصروفات</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            متابعة الرصيد اللحظي، كشوفات مسحوبات المالك الشخصية، وكشف المصروفات الإدارية بالتواريخ.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shadow"
          >
            <Printer className="w-4 h-4" />
            <span>طباعة الكشف</span>
          </button>

          <button
            onClick={() => setShowAddTxModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-md shadow-emerald-950/20"
          >
            <Plus className="w-4 h-4" />
            <span>تسجيل سحب / إيداع / مصروفات</span>
          </button>
        </div>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Real-time Cash Balance */}
        <div className="bg-gradient-to-tr from-slate-900 via-slate-800 to-emerald-950 text-white rounded-2xl p-5 shadow-lg border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-300 font-semibold">الرصيد المتاح بالخزينة</span>
            <Wallet className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400 dir-ltr text-right">
            {formatCurrency(treasury.currentCashBalance)}
          </div>
          <p className="text-[10px] text-slate-400">تحديث تلقائي بعد كافة العمليات</p>
        </div>

        {/* Total Owner Withdrawals */}
        <div
          onClick={() => setFilterTab('OWNER')}
          className={`p-5 rounded-2xl border transition cursor-pointer shadow-sm ${
            filterTab === 'OWNER'
              ? 'bg-purple-900 text-white border-purple-700 ring-2 ring-purple-500'
              : 'bg-white text-slate-900 border-slate-200/80 hover:bg-purple-50/50'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className={`text-xs font-bold ${filterTab === 'OWNER' ? 'text-purple-200' : 'text-slate-500'}`}>
              مسحوبات صاحب الشركة
            </span>
            <User className={`w-5 h-5 ${filterTab === 'OWNER' ? 'text-purple-300' : 'text-purple-600'}`} />
          </div>
          <div className={`text-2xl font-black dir-ltr text-right ${filterTab === 'OWNER' ? 'text-white' : 'text-purple-700'}`}>
            {formatCurrency(totalOwnerWithdrawals)}
          </div>
          <p className={`text-[10px] mt-1 ${filterTab === 'OWNER' ? 'text-purple-200' : 'text-slate-400'}`}>
            عرض كشف مسحوبات المالك بالتواريخ
          </p>
        </div>

        {/* Total Administrative Expenses */}
        <div
          onClick={() => setFilterTab('EXPENSE')}
          className={`p-5 rounded-2xl border transition cursor-pointer shadow-sm ${
            filterTab === 'EXPENSE'
              ? 'bg-red-900 text-white border-red-700 ring-2 ring-red-500'
              : 'bg-white text-slate-900 border-slate-200/80 hover:bg-red-50/50'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className={`text-xs font-bold ${filterTab === 'EXPENSE' ? 'text-red-200' : 'text-slate-500'}`}>
              إجمالي المصروفات الإدارية
            </span>
            <Receipt className={`w-5 h-5 ${filterTab === 'EXPENSE' ? 'text-red-300' : 'text-red-600'}`} />
          </div>
          <div className={`text-2xl font-black dir-ltr text-right ${filterTab === 'EXPENSE' ? 'text-white' : 'text-red-600'}`}>
            {formatCurrency(totalExpenses)}
          </div>
          <p className={`text-[10px] mt-1 ${filterTab === 'EXPENSE' ? 'text-red-200' : 'text-slate-400'}`}>
            عرض كشف المصروفات بالتواريخ
          </p>
        </div>

        {/* Initial Capital Setting */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs font-bold text-slate-500">رأس المال الافتتاحي</span>
            <button
              onClick={() => setEditingCapital(!editingCapital)}
              className="text-xs text-emerald-600 font-bold hover:underline"
            >
              {editingCapital ? 'إلغاء' : 'تعديل'}
            </button>
          </div>

          {!editingCapital ? (
            <div>
              <div className="text-xl font-black text-slate-900 dir-ltr text-right">
                {formatCurrency(treasury.initialCapital)}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <input
                type="number"
                min="0"
                value={newCapitalValue}
                onChange={(e) => setNewCapitalValue(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-bold text-slate-900"
              />
              <button
                onClick={handleSaveCapital}
                className="w-full bg-emerald-600 text-white font-bold py-1 rounded-lg text-xs"
              >
                حفظ
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Treasury Journal Statements Table & Filter Tabs */}
      <div id="printable-statement" className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {/* Filter Navigation Tabs */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setFilterTab('ALL')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                filterTab === 'ALL'
                  ? 'bg-slate-900 text-white shadow'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              كافة الحركات ({transactions.length})
            </button>

            <button
              onClick={() => setFilterTab('OWNER')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                filterTab === 'OWNER'
                  ? 'bg-purple-700 text-white shadow'
                  : 'bg-purple-50 text-purple-900 hover:bg-purple-100 border border-purple-200'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>كشف مسحوبات المالك ({transactions.filter((t) => t.type === 'OWNER_WITHDRAWAL').length})</span>
            </button>

            <button
              onClick={() => setFilterTab('EXPENSE')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                filterTab === 'EXPENSE'
                  ? 'bg-red-700 text-white shadow'
                  : 'bg-red-50 text-red-900 hover:bg-red-100 border border-red-200'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>كشف المصروفات ({transactions.filter((t) => t.type === 'EXPENSE').length})</span>
            </button>

            <button
              onClick={() => setFilterTab('INCOME')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                filterTab === 'INCOME'
                  ? 'bg-emerald-700 text-white shadow'
                  : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 border border-emerald-200'
              }`}
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              <span>التحصيلات والإيداعات</span>
            </button>
          </div>

          <div className="text-xs font-bold text-slate-700">
            {filterTab === 'OWNER' && (
              <span className="text-purple-800 bg-purple-100 px-3 py-1 rounded-full dir-ltr">
                إجمالي المسحوبات: {formatCurrency(totalOwnerWithdrawals)}
              </span>
            )}
            {filterTab === 'EXPENSE' && (
              <span className="text-red-800 bg-red-100 px-3 py-1 rounded-full dir-ltr">
                إجمالي المصروفات: {formatCurrency(totalExpenses)}
              </span>
            )}
          </div>
        </div>

        {/* Transactions Table */}
        <div className="overflow-x-auto">
          {filteredTxs.length > 0 ? (
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-100/80 text-slate-700 text-xs font-bold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">م</th>
                  <th className="py-3 px-4">التاريخ والوقت</th>
                  <th className="py-3 px-4">بيان ووصف الحركة</th>
                  <th className="py-3 px-4">نوع العملية</th>
                  <th className="py-3 px-4 text-left">المبلغ (ج.م)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredTxs.map((tx, idx) => {
                  const isIncome =
                    tx.type === 'INSTALLMENT_COLLECTION' ||
                    tx.type === 'CAPITAL_INJECTION' ||
                    tx.type === 'INITIAL_CAPITAL';

                  const isOwner = tx.type === 'OWNER_WITHDRAWAL';
                  const isExpense = tx.type === 'EXPENSE';

                  return (
                    <tr key={tx.id} className="hover:bg-slate-50 transition">
                      <td className="py-3.5 px-4 font-bold text-slate-500">{idx + 1}</td>
                      <td className="py-3.5 px-4 font-semibold text-slate-700 dir-ltr text-right">
                        {formatDateArabic(tx.date)}
                      </td>
                      <td className="py-3.5 px-4 font-extrabold text-slate-900">{tx.description}</td>
                      <td className="py-3.5 px-4">
                        {isOwner ? (
                          <span className="bg-purple-100 text-purple-900 font-bold px-2.5 py-0.5 rounded-full text-[11px]">
                            مسحوبات شخصية للمالك
                          </span>
                        ) : isExpense ? (
                          <span className="bg-red-100 text-red-900 font-bold px-2.5 py-0.5 rounded-full text-[11px]">
                            مصروفات إدارية
                          </span>
                        ) : isIncome ? (
                          <span className="bg-emerald-100 text-emerald-900 font-bold px-2.5 py-0.5 rounded-full text-[11px]">
                            إيداع / تحصيل
                          </span>
                        ) : (
                          <span className="bg-slate-100 text-slate-800 font-bold px-2.5 py-0.5 rounded-full text-[11px]">
                            تمويل عملية
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-left font-black text-base dir-ltr">
                        <span
                          className={
                            isOwner
                              ? 'text-purple-700'
                              : isExpense
                              ? 'text-red-600'
                              : isIncome
                              ? 'text-emerald-600'
                              : 'text-slate-800'
                          }
                        >
                          {isIncome ? '+' : '-'}{formatCurrency(tx.amount)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="p-8 text-center text-slate-500 text-xs">
              لا توجد حركات مسجلة ضمن هذه الفئة حالياً.
            </div>
          )}
        </div>
      </div>

      {/* Manual Transaction Modal */}
      {showAddTxModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddManualTx}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-2">
              تسجيل حركة بالخزينة (سحب / إيداع / مصروفات)
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">نوع الحركة *</label>
              <select
                value={txType}
                onChange={(e) => setTxType(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-800"
              >
                <option value="OWNER_WITHDRAWAL">مسحوبات شخصية لصاحب الشركة (-)</option>
                <option value="EXPENSE">خصم مصاريف إدارية وتشغيلية (-)</option>
                <option value="CAPITAL_INJECTION">إيداع / تغذية رصيد الخزينة (+)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">المبلغ (ج.م) *</label>
              <input
                type="number"
                min="1"
                required
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">تفاصيل ووصف الحركة</label>
              <input
                type="text"
                placeholder={
                  txType === 'OWNER_WITHDRAWAL'
                    ? 'مثال: سحب نقدي لحساب صاحب العمل الشخصي'
                    : txType === 'EXPENSE'
                    ? 'مثال: فواتير كهرباء وإيجار ومطبوعات'
                    : 'مثال: إضافة رأس مال جديد'
                }
                value={txDesc}
                onChange={(e) => setTxDesc(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setShowAddTxModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow"
              >
                تأكيد وحفظ الحركة
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
