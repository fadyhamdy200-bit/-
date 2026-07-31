export type InstallmentStatus = 'PENDING' | 'PAID' | 'OVERDUE' | 'PARTIAL';
export type PlanStatus = 'ACTIVE' | 'COMPLETED' | 'DEFAULTED';

export interface Customer {
  id: string;
  name: string;
  phone: string;
  nationalId: string;
  address: string;
  guarantorName?: string;
  guarantorPhone?: string;
  guarantorNationalId?: string;
  guarantorIdFront?: string; // Base64 image data URL
  guarantorIdBack?: string; // Base64 image data URL
  notes?: string;
  createdAt: string;
}

export interface InstallmentPlan {
  id: string;
  customerId: string;
  productName: string; // اسم البضاعة / وصف العملية
  principalAmount: number; // المبلغ الأساسي الخالي من الفايدة
  interestRatePercent: number; // نسبة الفائدة %
  interestAmount: number; // مبلغ الفايدة المحسوبة
  totalAmount: number; // إجمالي القيمة بالفائدة
  durationMonths: number; // عدد شهور التقسيط
  monthlyInstallment: number; // قيمة القسط الشهري
  startDate: string; // تاريخ أول قسط YYYY-MM-DD
  status: PlanStatus;
  createdAt: string;
}

export interface InstallmentItem {
  id: string;
  planId: string;
  customerId: string;
  installmentNumber: number; // رقم القسط (1 من 12)
  dueDate: string; // تاريخ استحقاق القسط YYYY-MM-DD
  amount: number; // مبلغ القسط الشهري
  principalPortion: number; // حصة أصل الدين
  interestPortion: number; // حصة الفائدة
  status: InstallmentStatus;
  paidDate?: string; // تاريخ السداد الفعلي
  paidAmount?: number;
  receiptNo?: string; // رقم إيصال التحصيل
  notes?: string;
}

export interface TreasuryTransaction {
  id: string;
  type: 'INITIAL_CAPITAL' | 'LOAN_DISBURSEMENT' | 'INSTALLMENT_COLLECTION' | 'CAPITAL_INJECTION' | 'EXPENSE' | 'OWNER_WITHDRAWAL';
  amount: number;
  date: string;
  description: string;
  customerId?: string;
  planId?: string;
  installmentId?: string;
}

export interface CompanyTreasury {
  initialCapital: number;
  currentCashBalance: number;
}

export interface AICreditAssessment {
  customerId: string;
  commitmentScore: number; // 0 - 100
  ratingLabel: string; // e.g. "عميل ممتاز ملتزم"
  recommendation: 'RECOMMENDED' | 'CONDITIONAL' | 'NOT_RECOMMENDED';
  recommendationTitle: string;
  analysisText: string;
  riskFactors: string[];
  suggestedMaxLimit: number;
  generatedMessageSuggestion?: string;
}

export interface ProfitFilter {
  period: 'all' | 'today' | 'this_month' | 'this_year' | 'custom';
  startDate?: string;
  endDate?: string;
}
