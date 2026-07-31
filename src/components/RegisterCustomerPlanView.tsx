import React, { useState } from 'react';
import {
  UserPlus,
  Calculator,
  Calendar,
  CheckCircle2,
  AlertCircle,
  FileText,
  DollarSign,
  Info,
  ShieldCheck,
  Building2,
  ChevronRight,
} from 'lucide-react';
import { Customer } from '../types';
import { storage, addMonthsToDate } from '../services/storage';
import { formatCurrency } from '../lib/formatters';

interface RegisterCustomerPlanViewProps {
  customers: Customer[];
  cashBalance: number;
  onPlanRegistered: () => void;
  setActiveTab: (tab: string) => void;
  initialValues?: {
    principalAmount?: number;
    interestRatePercent?: number;
    durationMonths?: number;
  };
}

export const RegisterCustomerPlanView: React.FC<RegisterCustomerPlanViewProps> = ({
  customers,
  cashBalance,
  onPlanRegistered,
  setActiveTab,
  initialValues,
}) => {
  // Form state
  const [useExistingCustomer, setUseExistingCustomer] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [address, setAddress] = useState('');
  const [guarantorName, setGuarantorName] = useState('');
  const [guarantorPhone, setGuarantorPhone] = useState('');
  const [guarantorNationalId, setGuarantorNationalId] = useState('');
  const [guarantorIdFront, setGuarantorIdFront] = useState<string>('');
  const [guarantorIdBack, setGuarantorIdBack] = useState<string>('');

  const handleImageUpload = (file: File, callback: (base64: string) => void) => {
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setErrorMsg('حجم الصورة كبير جداً، يرجى اختيار صورة أقل من 6 ميجابايت.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (reader.result) {
        callback(reader.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  // Financing details
  const [productName, setProductName] = useState('');
  const [principalAmount, setPrincipalAmount] = useState<number | ''>(initialValues?.principalAmount || 20000);
  const [interestRatePercent, setInterestRatePercent] = useState<number | ''>(
    initialValues?.interestRatePercent ?? 20
  );
  const [durationMonths, setDurationMonths] = useState<number | ''>(initialValues?.durationMonths || 12);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Auto-calculated values
  const principal = Number(principalAmount) || 0;
  const rate = Number(interestRatePercent) || 0;
  const months = Number(durationMonths) || 1;

  const calculatedInterest = Math.round(principal * (rate / 100));
  const totalAmount = principal + calculatedInterest;
  const monthlyInstallment = Math.round(totalAmount / Math.max(1, months));

  // Generated schedule preview
  const schedulePreview = Array.from({ length: Math.min(24, Math.max(1, months)) }).map((_, idx) => {
    const dueDate = addMonthsToDate(startDate, idx);
    return {
      monthNo: idx + 1,
      dueDate,
      amount: monthlyInstallment,
    };
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (useExistingCustomer) {
      if (!selectedCustomerId) {
        setErrorMsg('برجاء اختيار عميل من القائمة.');
        return;
      }
    } else {
      if (!customerName.trim()) {
        setErrorMsg('برجاء إدخال اسم العميل الرباعي.');
        return;
      }
      if (!phone.trim()) {
        setErrorMsg('برجاء إدخال رقم هاتف العميل.');
        return;
      }
      if (!nationalId.trim() || nationalId.trim().length < 10) {
        setErrorMsg('برجاء إدخال الرقم القومي المكون من 14 رقم بشكل صحيح.');
        return;
      }
    }

    if (principal <= 0) {
      setErrorMsg('برجاء إدخال مبلغ القسط الأساسي/التمويل.');
      return;
    }

    if (principal > cashBalance) {
      setErrorMsg(`رصيد الخزينة المتاح حالياً (${formatCurrency(cashBalance)}) غير كافٍ لتمويل هذا المبلغ (${formatCurrency(principal)}). برجاء تغذية الخزينة أولاً.`);
      return;
    }

    if (months <= 0) {
      setErrorMsg('برجاء إدخال عدد شهور التقسيط بشكل صحيح.');
      return;
    }

    try {
      const result = storage.registerNewPlan({
        customerName,
        phone,
        nationalId,
        address,
        guarantorName,
        guarantorPhone,
        guarantorNationalId,
        guarantorIdFront,
        guarantorIdBack,
        productName: productName || 'عملية تقسيط أجهزة / بضاعة',
        principalAmount: principal,
        interestRatePercent: rate,
        durationMonths: months,
        startDate,
        existingCustomerId: useExistingCustomer ? selectedCustomerId : undefined,
      });

      setSuccessMsg(`تم تسجيل عملية التقسيط بنجاح للعميل (${result.customer.name}) بقسط شهري ${formatCurrency(monthlyInstallment)} وتخصيم المبلغ من الخزينة!`);
      onPlanRegistered();

      // Reset form or navigate
      setTimeout(() => {
        setActiveTab('collection');
      }, 1800);
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء حفظ عملية التقسيط.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <UserPlus className="w-6 h-6 text-emerald-600" />
            <span>تسجيل عميل جديد وعملية تقسيط</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            إدخال كافة بيانات العميل، احتساب نسبة الفائدة، وإنشاء جدول الأقساط الشهرية تلقائياً.
          </p>
        </div>
        <div className="text-left bg-emerald-50 border border-emerald-200/60 p-3 rounded-xl">
          <div className="text-[10px] text-emerald-800 font-semibold">رصيد الخزينة المتاح للتمويل</div>
          <div className="text-base font-bold text-emerald-700 dir-ltr">{formatCurrency(cashBalance)}</div>
        </div>
      </div>

      {/* Messages */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-3 font-semibold">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Form Inputs */}
        <div className="lg:col-span-7 space-y-6">
          {/* Section 1: Customer Info */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-600" />
                <span>1. بيانات العميل والضامن</span>
              </h3>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useExistingCustomer}
                  onChange={(e) => setUseExistingCustomer(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <span>اختيار عميل مسجل سابقاً</span>
              </label>
            </div>

            {useExistingCustomer ? (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">اختر العميل من القائمة *</label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                >
                  <option value="">-- اختر العميل --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} - هاتف: {c.phone} - قومي: {c.nationalId}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">اسم العميل الرباعي *</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: أحمد محمود السيد عبد القادر"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">رقم الهاتف *</label>
                  <input
                    type="tel"
                    required
                    placeholder="01012345678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 dir-ltr text-right"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">الرقم القومي (14 رقم) *</label>
                  <input
                    type="text"
                    required
                    maxLength={14}
                    placeholder="29801010101234"
                    value={nationalId}
                    onChange={(e) => setNationalId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 dir-ltr text-right"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">العنوان التفصيلي</label>
                  <input
                    type="text"
                    placeholder="المحافظة - المدينة - اسم الشارع رقم العمارة"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">اسم الضامن (اختياري)</label>
                  <input
                    type="text"
                    placeholder="اسم ضامن العميل"
                    value={guarantorName}
                    onChange={(e) => setGuarantorName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">رقم هاتف الضامن</label>
                  <input
                    type="tel"
                    placeholder="01299887766"
                    value={guarantorPhone}
                    onChange={(e) => setGuarantorPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 dir-ltr text-right"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">الرقم القومي للضامن (14 رقم)</label>
                  <input
                    type="text"
                    maxLength={14}
                    placeholder="29805050101234"
                    value={guarantorNationalId}
                    onChange={(e) => setGuarantorNationalId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 dir-ltr text-right"
                  />
                </div>

                {/* Guarantor ID Front & Back Photo Uploaders */}
                <div className="sm:col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-3">
                  <span className="block text-xs font-extrabold text-slate-800">
                    رفع صور بطاقة الرقم القومي للضامن (وجه وظهر)
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Front Photo */}
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-600">صورة البطاقة (الوجه الأمامي)</label>
                      {guarantorIdFront ? (
                        <div className="relative rounded-xl overflow-hidden border border-slate-300 h-32 bg-slate-900 group">
                          <img src={guarantorIdFront} alt="Guarantor ID Front" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setGuarantorIdFront('')}
                            className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-1 text-xs shadow hover:bg-red-700"
                            title="حذف الصورة"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center h-32 border-2 border-dashed border-slate-300 rounded-xl hover:border-emerald-500 bg-white cursor-pointer transition p-2 text-center">
                          <span className="text-xs font-bold text-emerald-700">اضغط لرفع الوجه الأمامي</span>
                          <span className="text-[10px] text-slate-400 mt-1">PNG, JPG, WEBP (حتى 6MB)</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files?.[0]) {
                                handleImageUpload(e.target.files[0], setGuarantorIdFront);
                              }
                            }}
                          />
                        </label>
                      )}
                    </div>

                    {/* Back Photo */}
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-600">صورة البطاقة (الظهر)</label>
                      {guarantorIdBack ? (
                        <div className="relative rounded-xl overflow-hidden border border-slate-300 h-32 bg-slate-900 group">
                          <img src={guarantorIdBack} alt="Guarantor ID Back" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setGuarantorIdBack('')}
                            className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-1 text-xs shadow hover:bg-red-700"
                            title="حذف الصورة"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center h-32 border-2 border-dashed border-slate-300 rounded-xl hover:border-emerald-500 bg-white cursor-pointer transition p-2 text-center">
                          <span className="text-xs font-bold text-emerald-700">اضغط لرفع ظهر البطاقة</span>
                          <span className="text-[10px] text-slate-400 mt-1">PNG, JPG, WEBP (حتى 6MB)</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files?.[0]) {
                                handleImageUpload(e.target.files[0], setGuarantorIdBack);
                              }
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Section 2: Installment Terms & Interest Calculation */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-base border-b border-slate-100 pb-3 flex items-center gap-2">
              <Calculator className="w-4 h-4 text-emerald-600" />
              <span>2. تفاصيل عملية التمويل والفايدة</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">اسم البضاعة / وصف السلعة المبيعة</label>
                <input
                  type="text"
                  placeholder="مثال: هاتف آيفون 15 برو / شاشة 55 بوصة / أجهزة كهربائية"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">مبلغ السلعة الأساسي (أصل الدين) *</label>
                <div className="relative">
                  <input
                    type="number"
                    min="100"
                    required
                    value={principalAmount}
                    onChange={(e) => setPrincipalAmount(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 pl-12"
                  />
                  <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-bold">ج.م</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">نسبة الفائدة % *</label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="200"
                    step="0.5"
                    required
                    value={interestRatePercent}
                    onChange={(e) => setInterestRatePercent(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-emerald-600 focus:ring-2 focus:ring-emerald-500 pl-8"
                  />
                  <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-bold">%</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">عدد شهور التقسيط *</label>
                <select
                  value={durationMonths}
                  onChange={(e) => setDurationMonths(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 font-bold text-slate-800"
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
                <label className="block text-xs font-bold text-slate-700 mb-1">بداية تاريخ أول قسط *</label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 font-bold text-slate-800"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3.5 rounded-xl shadow-lg shadow-emerald-900/20 text-base transition flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-5 h-5" />
            <span>إتمام التسجيل وتخصيم التمويل من الخزينة</span>
          </button>
        </div>

        {/* Right Column: Live Calculation Summary & Schedule Preview */}
        <div className="lg:col-span-5 space-y-6">
          {/* Summary Financial Card */}
          <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl border border-slate-800 space-y-5">
            <h3 className="text-base font-bold text-white border-b border-slate-800 pb-3 flex items-center justify-between">
              <span>ملخص عملية التمويل</span>
              <span className="text-xs bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-full font-medium">
                حساب فوري
              </span>
            </h3>

            <div className="space-y-3.5 text-sm">
              <div className="flex items-center justify-between text-slate-300">
                <span>أصل مبلغ السلعة:</span>
                <span className="font-bold text-white dir-ltr">{formatCurrency(principal)}</span>
              </div>

              <div className="flex items-center justify-between text-slate-300">
                <span>مبلغ الفايدة المحسوبة ({rate}%):</span>
                <span className="font-bold text-emerald-400 dir-ltr">+{formatCurrency(calculatedInterest)}</span>
              </div>

              <div className="flex items-center justify-between text-slate-300 pt-2 border-t border-slate-800">
                <span className="font-bold text-white">إجمالي المبلغ المستحق:</span>
                <span className="font-black text-xl text-white dir-ltr">{formatCurrency(totalAmount)}</span>
              </div>

              {/* Monthly Installment Highlight Box */}
              <div className="bg-gradient-to-tr from-emerald-900/60 to-slate-800 border border-emerald-500/40 p-4 rounded-xl text-center my-3">
                <div className="text-xs text-emerald-300 font-medium mb-1">قيمة القسط الشهري المطلوبة</div>
                <div className="text-3xl font-black text-emerald-400 dir-ltr">{formatCurrency(monthlyInstallment)}</div>
                <div className="text-[11px] text-slate-300 mt-1">يُدفع شهرياً لمدة {months} شهر</div>
              </div>
            </div>
          </div>

          {/* Schedule Breakdown Table */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-emerald-600" />
                <span>جدول استحقاق الأقساط الشهرية</span>
              </h4>
              <span className="text-[11px] text-slate-400">{months} قسط</span>
            </div>

            <div className="max-h-64 overflow-y-auto pr-1 divide-y divide-slate-100 text-xs">
              {schedulePreview.map((item) => (
                <div key={item.monthNo} className="py-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[10px]">
                      {item.monthNo}
                    </span>
                    <span className="text-slate-600 font-medium">قسط شهر {item.monthNo}</span>
                  </div>
                  <div className="text-slate-500">{item.dueDate}</div>
                  <div className="font-bold text-slate-900 dir-ltr">{formatCurrency(item.amount)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
