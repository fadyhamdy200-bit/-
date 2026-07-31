import {
  Customer,
  InstallmentPlan,
  InstallmentItem,
  InstallmentStatus,
  TreasuryTransaction,
  CompanyTreasury,
  ProfitFilter,
} from '../types';
import {
  INITIAL_CUSTOMERS,
  INITIAL_PLANS,
  INITIAL_INSTALLMENTS,
  INITIAL_TRANSACTIONS,
  INITIAL_TREASURY,
} from '../data/mockData';

const STORAGE_KEYS = {
  CUSTOMERS: 'tayseer_customers_v1',
  PLANS: 'tayseer_plans_v1',
  INSTALLMENTS: 'tayseer_installments_v1',
  TRANSACTIONS: 'tayseer_transactions_v1',
  TREASURY: 'tayseer_treasury_v1',
};

// Helper to calculate due dates per month
export function addMonthsToDate(dateStr: string, monthsToAdd: number): string {
  const d = new Date(dateStr);
  d.setMonth(d.getMonth() + monthsToAdd);
  return d.toISOString().split('T')[0];
}

class StorageService {
  private getItem<T>(key: string, defaultValue: T): T {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : defaultValue;
    } catch (e) {
      console.error(`Error reading ${key} from storage:`, e);
      return defaultValue;
    }
  }

  private setItem<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error(`Error writing ${key} to storage:`, e);
    }
  }

  // Getters
  getCustomers(): Customer[] {
    return this.getItem<Customer[]>(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS);
  }

  getPlans(): InstallmentPlan[] {
    return this.getItem<InstallmentPlan[]>(STORAGE_KEYS.PLANS, INITIAL_PLANS);
  }

  getInstallments(): InstallmentItem[] {
    const raw = this.getItem<InstallmentItem[]>(STORAGE_KEYS.INSTALLMENTS, INITIAL_INSTALLMENTS);
    const today = new Date().toISOString().split('T')[0];
    
    // Auto mark PENDING items as OVERDUE if dueDate < today
    return raw.map((item) => {
      if (item.status === 'PENDING' && item.dueDate < today) {
        return { ...item, status: 'OVERDUE' };
      }
      return item;
    });
  }

  getTransactions(): TreasuryTransaction[] {
    return this.getItem<TreasuryTransaction[]>(STORAGE_KEYS.TRANSACTIONS, INITIAL_TRANSACTIONS);
  }

  getTreasury(): CompanyTreasury {
    const initial = this.getItem<CompanyTreasury>(STORAGE_KEYS.TREASURY, INITIAL_TREASURY);
    // Recalculate cash balance dynamically to guarantee consistency
    const txs = this.getTransactions();
    let balance = initial.initialCapital;

    txs.forEach((tx) => {
      if (tx.type === 'INITIAL_CAPITAL') return; // Handled by initialCapital
      if (tx.type === 'LOAN_DISBURSEMENT' || tx.type === 'EXPENSE' || tx.type === 'OWNER_WITHDRAWAL') {
        balance -= tx.amount;
      } else if (tx.type === 'INSTALLMENT_COLLECTION' || tx.type === 'CAPITAL_INJECTION') {
        balance += tx.amount;
      }
    });

    return {
      initialCapital: initial.initialCapital,
      currentCashBalance: balance,
    };
  }

  // Setters / Updates
  updateInitialCapital(newCapital: number): CompanyTreasury {
    const treasury = this.getTreasury();
    treasury.initialCapital = newCapital;
    this.setItem(STORAGE_KEYS.TREASURY, treasury);

    // Record or update INITIAL_CAPITAL transaction
    const txs = this.getTransactions();
    const idx = txs.findIndex((t) => t.type === 'INITIAL_CAPITAL');
    if (idx >= 0) {
      txs[idx].amount = newCapital;
    } else {
      txs.unshift({
        id: 'tx-cap-init',
        type: 'INITIAL_CAPITAL',
        amount: newCapital,
        date: new Date().toISOString(),
        description: 'تعديل رأسمال الخزينة الرئيسي',
      });
    }
    this.setItem(STORAGE_KEYS.TRANSACTIONS, txs);
    return this.getTreasury();
  }

  // Add customer + Installment plan
  registerNewPlan(data: {
    customerName: string;
    phone: string;
    nationalId: string;
    address: string;
    guarantorName?: string;
    guarantorPhone?: string;
    guarantorNationalId?: string;
    guarantorIdFront?: string;
    guarantorIdBack?: string;
    productName: string;
    principalAmount: number;
    interestRatePercent: number;
    durationMonths: number;
    startDate: string;
    existingCustomerId?: string;
  }): { customer: Customer; plan: InstallmentPlan; installments: InstallmentItem[] } {
    const customers = this.getCustomers();
    const plans = this.getPlans();
    const installments = this.getInstallments();
    const txs = this.getTransactions();

    let customer: Customer;
    if (data.existingCustomerId) {
      const found = customers.find((c) => c.id === data.existingCustomerId);
      if (found) {
        customer = found;
        // Optionally update guarantor details if provided
        if (data.guarantorIdFront) customer.guarantorIdFront = data.guarantorIdFront;
        if (data.guarantorIdBack) customer.guarantorIdBack = data.guarantorIdBack;
        if (data.guarantorNationalId) customer.guarantorNationalId = data.guarantorNationalId;
        this.setItem(STORAGE_KEYS.CUSTOMERS, customers);
      } else {
        throw new Error('Customer not found');
      }
    } else {
      customer = {
        id: 'cust-' + Date.now(),
        name: data.customerName.trim(),
        phone: data.phone.trim(),
        nationalId: data.nationalId.trim(),
        address: data.address.trim(),
        guarantorName: data.guarantorName?.trim(),
        guarantorPhone: data.guarantorPhone?.trim(),
        guarantorNationalId: data.guarantorNationalId?.trim(),
        guarantorIdFront: data.guarantorIdFront,
        guarantorIdBack: data.guarantorIdBack,
        createdAt: new Date().toISOString(),
      };
      customers.unshift(customer);
      this.setItem(STORAGE_KEYS.CUSTOMERS, customers);
    }

    // Compute interest and monthly breakdown
    const interestAmount = Math.round(data.principalAmount * (data.interestRatePercent / 100));
    const totalAmount = data.principalAmount + interestAmount;
    const monthlyInstallment = Math.round(totalAmount / data.durationMonths);

    const plan: InstallmentPlan = {
      id: 'plan-' + Date.now(),
      customerId: customer.id,
      productName: data.productName.trim() || 'عملية تقسيط أجهزة / بضاعة',
      principalAmount: data.principalAmount,
      interestRatePercent: data.interestRatePercent,
      interestAmount,
      totalAmount,
      durationMonths: data.durationMonths,
      monthlyInstallment,
      startDate: data.startDate,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };

    plans.unshift(plan);
    this.setItem(STORAGE_KEYS.PLANS, plans);

    // Generate monthly installment items
    const newInstallments: InstallmentItem[] = [];
    const monthlyPrincipal = Math.round(data.principalAmount / data.durationMonths);
    const monthlyInterest = Math.round(interestAmount / data.durationMonths);
    const today = new Date().toISOString().split('T')[0];

    for (let i = 0; i < data.durationMonths; i++) {
      const dueDate = addMonthsToDate(data.startDate, i);
      const isPast = dueDate < today;

      newInstallments.push({
        id: `inst-${plan.id}-${i + 1}`,
        planId: plan.id,
        customerId: customer.id,
        installmentNumber: i + 1,
        dueDate,
        amount: monthlyInstallment,
        principalPortion: monthlyPrincipal,
        interestPortion: monthlyInterest,
        status: isPast ? 'OVERDUE' : 'PENDING',
      });
    }

    this.setItem(STORAGE_KEYS.INSTALLMENTS, [...installments, ...newInstallments]);

    // Record Loan Disbursement in Treasury
    const tx: TreasuryTransaction = {
      id: 'tx-' + Date.now(),
      type: 'LOAN_DISBURSEMENT',
      amount: data.principalAmount,
      date: new Date().toISOString(),
      description: `تمويل عملية تقسيط جديدة (${customer.name} - ${plan.productName})`,
      customerId: customer.id,
      planId: plan.id,
    };
    txs.unshift(tx);
    this.setItem(STORAGE_KEYS.TRANSACTIONS, txs);

    return { customer, plan, installments: newInstallments };
  }

  // Pay Installment with support for Full / Partial payment and Rollover
  payInstallment(
    installmentId: string,
    notes?: string,
    customPaidAmount?: number,
    rolloverRemainingToNext: boolean = true
  ): {
    updatedItem: InstallmentItem;
    receiptNo: string;
    rolloverAmount: number;
    nextItemUpdated?: InstallmentItem;
  } {
    const installments = this.getInstallments();
    const plans = this.getPlans();
    const customers = this.getCustomers();
    const txs = this.getTransactions();

    const idx = installments.findIndex((i) => i.id === installmentId);
    if (idx === -1) throw new Error('القسط غير موجود');

    const item = installments[idx];
    const plan = plans.find((p) => p.id === item.planId);
    const customer = customers.find((c) => c.id === item.customerId);

    const receiptNo = 'REC-' + Math.floor(100000 + Math.random() * 900000);
    const today = new Date().toISOString().split('T')[0];

    const currentPaid = item.paidAmount || 0;
    const requiredBalance = item.amount - currentPaid;

    // Determine actual amount paid in this transaction
    let paidNow = customPaidAmount !== undefined && !isNaN(customPaidAmount) ? customPaidAmount : requiredBalance;
    if (paidNow < 0) paidNow = 0;

    const newTotalPaid = currentPaid + paidNow;
    const isFullPayment = newTotalPaid >= item.amount;
    let rolloverAmount = 0;
    let nextItemUpdated: InstallmentItem | undefined;

    const newStatus: InstallmentStatus = isFullPayment ? 'PAID' : 'PARTIAL';

    if (!isFullPayment && rolloverRemainingToNext) {
      rolloverAmount = item.amount - newTotalPaid;

      // Find the next non-PAID installment for this plan
      const nextIdx = installments.findIndex(
        (i) => i.planId === item.planId && i.installmentNumber > item.installmentNumber && i.status !== 'PAID'
      );

      if (nextIdx !== -1) {
        const nextItem = installments[nextIdx];
        const updatedNext: InstallmentItem = {
          ...nextItem,
          amount: nextItem.amount + rolloverAmount,
          notes: (nextItem.notes ? nextItem.notes + ' | ' : '') + `مُرحّل من قسط (${item.installmentNumber}) مبلغ ${rolloverAmount} ج.م`,
        };
        installments[nextIdx] = updatedNext;
        nextItemUpdated = updatedNext;
      } else {
        // If there is no next installment, create a new extension installment item
        const maxInstallmentNum = installments
          .filter((i) => i.planId === item.planId)
          .reduce((max, i) => Math.max(max, i.installmentNumber), item.installmentNumber);

        const newDueDate = addMonthsToDate(item.dueDate, 1);
        const extensionItem: InstallmentItem = {
          id: `inst-${item.planId}-${maxInstallmentNum + 1}`,
          planId: item.planId,
          customerId: item.customerId,
          installmentNumber: maxInstallmentNum + 1,
          dueDate: newDueDate,
          amount: rolloverAmount,
          principalPortion: rolloverAmount,
          interestPortion: 0,
          status: 'PENDING',
          notes: `قسط إضافي مرحل من قسط رقم (${item.installmentNumber})`,
        };
        installments.push(extensionItem);
        nextItemUpdated = extensionItem;

        if (plan) {
          plan.durationMonths += 1;
          this.setItem(STORAGE_KEYS.PLANS, plans);
        }
      }
    }

    const updatedItem: InstallmentItem = {
      ...item,
      status: newStatus,
      paidDate: today,
      paidAmount: newTotalPaid,
      receiptNo,
      notes: notes
        ? `${notes}${rolloverAmount > 0 ? ` (سداد جزئي - متبقي ${rolloverAmount} ج.م مُرحّل)` : ''}`
        : rolloverAmount > 0
        ? `سداد جزئي - متبقي ${rolloverAmount} ج.م مُرحّل للشهر التالي`
        : item.notes,
    };

    installments[idx] = updatedItem;
    this.setItem(STORAGE_KEYS.INSTALLMENTS, installments);

    // Record collection transaction for actual paidNow amount
    if (paidNow > 0) {
      const tx: TreasuryTransaction = {
        id: 'tx-' + Date.now(),
        type: 'INSTALLMENT_COLLECTION',
        amount: paidNow,
        date: new Date().toISOString(),
        description: `تحصيل ${isFullPayment ? 'قسط كامل' : 'جزء من قسط'} رقم (${item.installmentNumber}) لـ (${customer?.name || 'عميل'}) - إيصال ${receiptNo}`,
        customerId: item.customerId,
        planId: item.planId,
        installmentId: item.id,
      };
      txs.unshift(tx);
      this.setItem(STORAGE_KEYS.TRANSACTIONS, txs);
    }

    // Check if plan completed
    if (plan) {
      const planItems = installments.filter((i) => i.planId === plan.id);
      const allPaid = planItems.every((i) => i.status === 'PAID');
      if (allPaid) {
        plan.status = 'COMPLETED';
        this.setItem(STORAGE_KEYS.PLANS, plans);
      }
    }

    return { updatedItem, receiptNo, rolloverAmount, nextItemUpdated };
  }

  // Financial Stats & Profits
  getProfitAnalytics(filter: ProfitFilter) {
    const installments = this.getInstallments();
    const plans = this.getPlans();
    const transactions = this.getTransactions();

    // Paid installments
    let paidList = installments.filter((i) => i.status === 'PAID');

    // Apply period filtering on paidDate
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    if (filter.period === 'today') {
      paidList = paidList.filter((i) => i.paidDate === todayStr);
    } else if (filter.period === 'this_month') {
      const yearMonth = todayStr.substring(0, 7); // YYYY-MM
      paidList = paidList.filter((i) => i.paidDate && i.paidDate.startsWith(yearMonth));
    } else if (filter.period === 'this_year') {
      const year = todayStr.substring(0, 4); // YYYY
      paidList = paidList.filter((i) => i.paidDate && i.paidDate.startsWith(year));
    } else if (filter.period === 'custom' && filter.startDate && filter.endDate) {
      paidList = paidList.filter((i) => i.paidDate && i.paidDate >= filter.startDate! && i.paidDate <= filter.endDate!);
    }

    // Earned profit from paid installments
    const earnedProfit = paidList.reduce((acc, item) => acc + item.interestPortion, 0);
    const totalCollectedVolume = paidList.reduce((acc, item) => acc + (item.paidAmount || item.amount), 0);

    // Total expected profits across all active plans
    const totalExpectedProfit = plans.reduce((acc, p) => acc + p.interestAmount, 0);
    const pendingProfit = Math.max(0, totalExpectedProfit - earnedProfit);

    // Profit per transaction breakdown
    const planBreakdown = plans.map((plan) => {
      const planPaid = installments.filter((i) => i.planId === plan.id && i.status === 'PAID');
      const earnedFromPlan = planPaid.reduce((acc, i) => acc + i.interestPortion, 0);
      return {
        plan,
        earnedInterest: earnedFromPlan,
        totalInterest: plan.interestAmount,
        paidInstallmentsCount: planPaid.length,
      };
    });

    return {
      earnedProfit,
      pendingProfit,
      totalExpectedProfit,
      totalCollectedVolume,
      countPaidInstallments: paidList.length,
      planBreakdown,
    };
  }

  // Reset to default sample data
  addTreasuryTransaction(txData: {
    type: 'INITIAL_CAPITAL' | 'LOAN_DISBURSEMENT' | 'INSTALLMENT_COLLECTION' | 'CAPITAL_INJECTION' | 'EXPENSE' | 'OWNER_WITHDRAWAL';
    amount: number;
    description: string;
    customerId?: string;
    planId?: string;
    installmentId?: string;
  }): TreasuryTransaction {
    const txs = this.getTransactions();
    const newTx: TreasuryTransaction = {
      id: 'tx-' + Date.now(),
      type: txData.type,
      amount: txData.amount,
      date: new Date().toISOString(),
      description: txData.description,
      customerId: txData.customerId,
      planId: txData.planId,
      installmentId: txData.installmentId,
    };
    txs.unshift(newTx);
    this.setItem(STORAGE_KEYS.TRANSACTIONS, txs);
    return newTx;
  }

  resetToDefaultData() {
    this.setItem(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS);
    this.setItem(STORAGE_KEYS.PLANS, INITIAL_PLANS);
    this.setItem(STORAGE_KEYS.INSTALLMENTS, INITIAL_INSTALLMENTS);
    this.setItem(STORAGE_KEYS.TRANSACTIONS, INITIAL_TRANSACTIONS);
    this.setItem(STORAGE_KEYS.TREASURY, INITIAL_TREASURY);
  }
}

export const storage = new StorageService();
