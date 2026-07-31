/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { RegisterCustomerPlanView } from './components/RegisterCustomerPlanView';
import { InstallmentCollectionView } from './components/InstallmentCollectionView';
import { CustomerStatementView } from './components/CustomerStatementView';
import { CompanyProfitsView } from './components/CompanyProfitsView';
import { TreasuryLedgerView } from './components/TreasuryLedgerView';
import { PrePurchaseCalculatorView } from './components/PrePurchaseCalculatorView';
import { AICreditAdvisorView } from './components/AICreditAdvisorView';

import { storage } from './services/storage';
import { Customer, InstallmentPlan, InstallmentItem, TreasuryTransaction, CompanyTreasury } from './types';
import { Building2, RotateCcw } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  // Application Data States
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [plans, setPlans] = useState<InstallmentPlan[]>([]);
  const [installments, setInstallments] = useState<InstallmentItem[]>([]);
  const [transactions, setTransactions] = useState<TreasuryTransaction[]>([]);
  const [treasury, setTreasury] = useState<CompanyTreasury>({ initialCapital: 150000, currentCashBalance: 150000 });

  // Navigation passing states
  const [selectedCustomerForCollection, setSelectedCustomerForCollection] = useState<string | undefined>(undefined);
  const [calculatorPreset, setCalculatorPreset] = useState<{
    principalAmount?: number;
    interestRatePercent?: number;
    durationMonths?: number;
  } | undefined>(undefined);

  // Load state from local storage engine
  const refreshData = () => {
    setCustomers(storage.getCustomers());
    setPlans(storage.getPlans());
    setInstallments(storage.getInstallments());
    setTransactions(storage.getTransactions());
    setTreasury(storage.getTreasury());
  };

  useEffect(() => {
    refreshData();
  }, []);

  // Alert counters
  const overdueCount = installments.filter((i) => i.status === 'OVERDUE').length;
  const todayStr = new Date().toISOString().split('T')[0];
  const dueSoonCount = installments.filter((i) => {
    if (i.status !== 'PENDING') return false;
    const diffDays = (new Date(i.dueDate).getTime() - new Date(todayStr).getTime()) / (1000 * 3600 * 24);
    return diffDays >= 0 && diffDays <= 7;
  }).length;

  // Reset data helper
  const handleResetDemoData = () => {
    if (confirm('هل أنت تأكد من استعادة البيانات الافتراضية التجريبية؟ سيتم إرجاع العملاء والأقساط والخزينة للوضع الأصلي.')) {
      storage.resetToDefaultData();
      refreshData();
    }
  };

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900 font-sans dir-rtl text-right selection:bg-emerald-500 selection:text-white flex flex-col lg:pr-72 overflow-x-hidden max-w-full">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        cashBalance={treasury.currentCashBalance}
        overdueCount={overdueCount}
        dueSoonCount={dueSoonCount}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'dashboard' && (
          <DashboardView
            treasury={treasury}
            customers={customers}
            plans={plans}
            installments={installments}
            transactions={transactions}
            setActiveTab={setActiveTab}
            onSelectCustomerForCollection={(custName) => setSelectedCustomerForCollection(custName)}
          />
        )}

        {activeTab === 'register' && (
          <RegisterCustomerPlanView
            customers={customers}
            cashBalance={treasury.currentCashBalance}
            onPlanRegistered={refreshData}
            setActiveTab={setActiveTab}
            initialValues={calculatorPreset}
          />
        )}

        {activeTab === 'collection' && (
          <InstallmentCollectionView
            customers={customers}
            plans={plans}
            installments={installments}
            selectedCustomerId={selectedCustomerForCollection}
            onPaymentProcessed={refreshData}
          />
        )}

        {activeTab === 'statement' && (
          <CustomerStatementView
            customers={customers}
            plans={plans}
            installments={installments}
            initialCustomerId={selectedCustomerForCollection}
          />
        )}

        {activeTab === 'profits' && (
          <CompanyProfitsView customers={customers} />
        )}

        {activeTab === 'treasury' && (
          <TreasuryLedgerView
            treasury={treasury}
            transactions={transactions}
            onTreasuryUpdated={refreshData}
          />
        )}

        {activeTab === 'calculator' && (
          <PrePurchaseCalculatorView
            onTransferToRegister={(data) => {
              setCalculatorPreset(data);
              setActiveTab('register');
            }}
          />
        )}

        {activeTab === 'ai' && (
          <AICreditAdvisorView
            customers={customers}
            plans={plans}
            installments={installments}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 text-slate-400 py-6 mt-12 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-emerald-400" />
            <span>نظام تيسير - برنامج إدارة مبيعات التقسيط وحساب الفوائد والخزينة</span>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={handleResetDemoData}
              className="text-slate-400 hover:text-amber-400 font-medium flex items-center gap-1 transition"
              title="إعادة ضبط واستعادة البيانات التوضيحية"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>استعادة البيانات التجريبية</span>
            </button>
            <span>جميع الحقوق محفوظة © {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
