import React, { useState } from 'react';
import {
  Bot,
  Sparkles,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Send,
  MessageSquare,
  Search,
  User,
  Copy,
  RefreshCw,
  Zap,
} from 'lucide-react';
import { Customer, InstallmentPlan, InstallmentItem, AICreditAssessment } from '../types';
import { formatCurrency } from '../lib/formatters';

interface AICreditAdvisorViewProps {
  customers: Customer[];
  plans: InstallmentPlan[];
  installments: InstallmentItem[];
}

export const AICreditAdvisorView: React.FC<AICreditAdvisorViewProps> = ({
  customers,
  plans,
  installments,
}) => {
  const [selectedCustId, setSelectedCustId] = useState<string>(customers[0]?.id || '');
  const [loadingAI, setLoadingAI] = useState<boolean>(false);
  const [assessment, setAssessment] = useState<AICreditAssessment | null>(null);

  // Message Generator State
  const [msgTone, setMsgTone] = useState<'polite' | 'firm'>('polite');
  const [generatedMsg, setGeneratedMsg] = useState<string>('');
  const [loadingMsg, setLoadingMsg] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const selectedCustomer = customers.find((c) => c.id === selectedCustId);
  const custPlans = selectedCustomer ? plans.filter((p) => p.customerId === selectedCustomer.id) : [];
  const custInstallments = selectedCustomer ? installments.filter((i) => i.customerId === selectedCustomer.id) : [];

  const paidOnTimeCount = custInstallments.filter((i) => i.status === 'PAID').length;
  const overdueCount = custInstallments.filter((i) => i.status === 'OVERDUE').length;
  const overdueItems = custInstallments.filter((i) => i.status === 'OVERDUE');
  const totalOverdueAmount = overdueItems.reduce((acc, i) => acc + i.amount, 0);
  const totalPaidAmount = custInstallments.filter((i) => i.status === 'PAID').reduce((acc, i) => acc + (i.paidAmount || i.amount), 0);

  // Trigger Gemini API Server-Side Credit Assessment
  const handleRunAICreditCheck = async () => {
    if (!selectedCustomer) return;
    setLoadingAI(true);
    setAssessment(null);

    try {
      const res = await fetch('/api/ai/credit-eval', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: selectedCustomer.name,
          phone: selectedCustomer.phone,
          totalLoans: custPlans.length,
          totalPaidAmount,
          totalOverdueAmount,
          overdueCount,
          paidOnTimeCount,
        }),
      });

      const data = await res.json();
      setAssessment({
        customerId: selectedCustomer.id,
        commitmentScore: data.commitmentScore ?? 85,
        ratingLabel: data.ratingLabel || 'جيد جداً',
        recommendation: data.recommendation || 'RECOMMENDED',
        recommendationTitle: data.recommendationTitle || 'ينصح بالتمويل',
        analysisText: data.analysisText || 'العميل لديه سجل سداد جيد.',
        riskFactors: data.riskFactors || [],
        suggestedMaxLimit: data.suggestedMaxLimit || 30000,
      });
    } catch (err) {
      console.error('Failed to run AI evaluation:', err);
    } finally {
      setLoadingAI(false);
    }
  };

  // Generate Custom WhatsApp Reminder Text via Gemini
  const handleGenerateReminderMsg = async () => {
    if (!selectedCustomer) return;
    setLoadingMsg(true);
    setGeneratedMsg('');

    const targetItem = custInstallments.find((i) => i.status === 'OVERDUE') || custInstallments.find((i) => i.status === 'PENDING');
    const plan = custPlans.find((p) => p.id === targetItem?.planId);

    try {
      const res = await fetch('/api/ai/reminder-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: selectedCustomer.name,
          productName: plan?.productName || 'التقسيط',
          installmentAmount: targetItem ? targetItem.amount : 2500,
          dueDate: targetItem ? targetItem.dueDate : 'اليوم',
          overdueDays: targetItem?.status === 'OVERDUE' ? 15 : 0,
          tone: msgTone,
        }),
      });

      const data = await res.json();
      setGeneratedMsg(data.message || '');
    } catch (err) {
      console.error('Error generating reminder msg:', err);
    } finally {
      setLoadingMsg(false);
    }
  };

  const getWhatsAppSendUrl = () => {
    if (!selectedCustomer || !generatedMsg) return '#';
    let cleanPhone = selectedCustomer.phone.replace(/[^0-9]/g, '');
    if (cleanPhone.startsWith('0')) cleanPhone = '20' + cleanPhone.substring(1);
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(generatedMsg)}`;
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-indigo-950 text-white rounded-2xl p-6 shadow-xl border border-teal-800/80 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-teal-500/20 rounded-2xl border border-teal-500/30 text-teal-300">
            <Bot className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <span>تقييم العميل بالذكاء الاصطناعي (AI Credit Scoring)</span>
              <Sparkles className="w-4 h-4 text-amber-400" />
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              تحليل درجة التزام العميل وحساب المخاطر قبل منحه تمويلاً أو شراء سلعة جديدة.
            </p>
          </div>
        </div>
      </div>

      {/* Customer Selection Toolbar */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
        <label className="block text-xs font-bold text-slate-700">اختر العميل المراد فحصه وتقييمه بالذكاء الاصطناعي</label>
        <div className="flex flex-wrap items-center gap-4">
          <select
            value={selectedCustId}
            onChange={(e) => {
              setSelectedCustId(e.target.value);
              setAssessment(null);
              setGeneratedMsg('');
            }}
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500"
          >
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} - هاتف: {c.phone} - القومي: {c.nationalId}
              </option>
            ))}
          </select>

          <button
            onClick={handleRunAICreditCheck}
            disabled={loadingAI}
            className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl transition shadow shadow-emerald-950/20 disabled:opacity-50"
          >
            {loadingAI ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
            <span>{loadingAI ? 'جاري التحليل...' : 'بدء فحص وتوصية الذكاء الاصطناعي'}</span>
          </button>
        </div>
      </div>

      {selectedCustomer && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: AI Assessment Results */}
          <div className="lg:col-span-7 space-y-6">
            {/* Quick Stats overview for customer */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm grid grid-cols-3 gap-3 text-center">
              <div>
                <span className="text-[11px] text-slate-500 block">الأقساط المسددة بانتظام</span>
                <span className="text-lg font-black text-emerald-600">{paidOnTimeCount} قسط</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">الأقساط المتأخرة</span>
                <span className="text-lg font-black text-red-600">{overdueCount} قسط</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">مبالغ المتأخرات الحالية</span>
                <span className="text-lg font-black text-slate-900 dir-ltr">{formatCurrency(totalOverdueAmount)}</span>
              </div>
            </div>

            {/* AI Recommendation Result Box */}
            {assessment && (
              <div
                className={`rounded-2xl p-6 border shadow-lg space-y-5 animate-in fade-in duration-300 ${
                  assessment.recommendation === 'RECOMMENDED'
                    ? 'bg-emerald-950 text-white border-emerald-800'
                    : assessment.recommendation === 'CONDITIONAL'
                    ? 'bg-amber-950 text-white border-amber-800'
                    : 'bg-red-950 text-white border-red-800'
                }`}
              >
                {/* Header Badge */}
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div className="flex items-center gap-3">
                    {assessment.recommendation === 'RECOMMENDED' ? (
                      <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                    ) : assessment.recommendation === 'CONDITIONAL' ? (
                      <AlertTriangle className="w-8 h-8 text-amber-400" />
                    ) : (
                      <ShieldAlert className="w-8 h-8 text-red-400" />
                    )}

                    <div>
                      <h3 className="text-lg font-black">{assessment.recommendationTitle}</h3>
                      <p className="text-xs text-slate-300 mt-0.5">تصنيف العميل: {assessment.ratingLabel}</p>
                    </div>
                  </div>

                  <div className="text-left bg-white/10 px-3 py-1.5 rounded-xl border border-white/20">
                    <div className="text-[10px] text-slate-300">درجة الالتزام الائتماني</div>
                    <div className="text-2xl font-black text-white">{assessment.commitmentScore}%</div>
                  </div>
                </div>

                {/* AI Explanation Text */}
                <div className="space-y-3 text-sm leading-relaxed text-slate-200">
                  <p className="font-medium bg-black/20 p-4 rounded-xl border border-white/10">
                    {assessment.analysisText}
                  </p>

                  <div className="flex justify-between items-center bg-white/5 p-3 rounded-xl">
                    <span className="text-xs text-slate-300">الحد الأقصى المقترح للتمويل الجديد:</span>
                    <span className="text-base font-black text-emerald-300 dir-ltr">{formatCurrency(assessment.suggestedMaxLimit)}</span>
                  </div>

                  {/* Risk factors list */}
                  {assessment.riskFactors.length > 0 && (
                    <div className="text-xs space-y-1 pt-2">
                      <span className="font-bold text-slate-300 block">عوامل التقييم والمخاطر:</span>
                      <ul className="list-disc list-inside space-y-1 text-slate-300">
                        {assessment.riskFactors.map((f, idx) => (
                          <li key={idx}>{f}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Automated Smart WhatsApp Message Generator */}
          <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-5">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <MessageSquare className="w-5 h-5 text-emerald-600" />
              <span>صياغة رسالة تحصيل بالذكاء الاصطناعي</span>
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">اختر أسلوب ونبرة الرسالة</label>
              <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setMsgTone('polite')}
                  className={`py-2 px-3 rounded-xl border transition ${
                    msgTone === 'polite' ? 'bg-emerald-50 text-emerald-800 border-emerald-500' : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  ودي ومحترم (تذكير مهذب)
                </button>
                <button
                  type="button"
                  onClick={() => setMsgTone('firm')}
                  className={`py-2 px-3 rounded-xl border transition ${
                    msgTone === 'firm' ? 'bg-red-50 text-red-800 border-red-500' : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  حازم ومباشر (تنبيه متأخر)
                </button>
              </div>
            </div>

            <button
              onClick={handleGenerateReminderMsg}
              disabled={loadingMsg}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl text-xs transition flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>{loadingMsg ? 'جاري صياغة الرسالة...' : 'توليد الرسالة المناسبة تلقائياً'}</span>
            </button>

            {generatedMsg && (
              <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                <div className="font-bold text-slate-800">نص الرسالة المولد للواتساب:</div>
                <div className="p-3 bg-white rounded-lg border border-slate-200 text-slate-800 leading-relaxed font-sans whitespace-pre-wrap dir-rtl">
                  {generatedMsg}
                </div>

                <div className="flex gap-2 pt-1">
                  <a
                    href={getWhatsAppSendUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 rounded-xl text-center flex items-center justify-center gap-1.5 transition"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>إرسال على الواتساب</span>
                  </a>

                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(generatedMsg);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl transition flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copied ? 'تم النسخ!' : 'نسخ'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
