import React from 'react';
import {
  LayoutDashboard,
  UserPlus,
  Receipt,
  FileText,
  TrendingUp,
  Wallet,
  Calculator,
  Bot,
  Bell,
  Building2,
} from 'lucide-react';
import { formatCurrency } from '../lib/formatters';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  cashBalance: number;
  overdueCount: number;
  dueSoonCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  cashBalance,
  overdueCount,
  dueSoonCount,
}) => {
  const navItems = [
    { id: 'dashboard', label: 'الرئيسية', icon: LayoutDashboard },
    { id: 'register', label: 'تسجيل تقسيط جديد', icon: UserPlus },
    { id: 'collection', label: 'تحصيل الأقساط', icon: Receipt },
    { id: 'statement', label: 'كشف حساب عميل', icon: FileText },
    { id: 'profits', label: 'تقرير الأرباح', icon: TrendingUp },
    { id: 'treasury', label: 'رصيد الخزينة', icon: Wallet },
    { id: 'calculator', label: 'حاسبة التقسيط', icon: Calculator },
    { id: 'ai', label: 'مستشار AI والتقييم', icon: Bot },
  ];

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-30 shadow-lg">
      {/* Top Status Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
        {/* Brand Logo & Name */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center text-white shadow-md shadow-emerald-900/50">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-white flex items-center gap-2">
              تيسير <span className="text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-medium">إدارة التقسيط والتمويل</span>
            </h1>
            <p className="text-xs text-slate-400">نظام المبيعات وحساب الفوائد والخزينة</p>
          </div>
        </div>

        {/* Live Treasury & Alerts Quick Widgets */}
        <div className="flex items-center gap-3 text-sm">
          {/* Overdue Alerts Button */}
          {(overdueCount > 0 || dueSoonCount > 0) && (
            <button
              onClick={() => setActiveTab('collection')}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 hover:bg-amber-500/20 transition"
              title="انقر لمراجعة تنبيهات التحصيل"
            >
              <Bell className="w-4 h-4 text-amber-400 animate-bounce" />
              <span className="font-semibold text-xs">
                {overdueCount > 0 && <span className="text-red-400 font-bold ml-1">{overdueCount} متأخر</span>}
                {dueSoonCount > 0 && <span>{dueSoonCount} مستحق قريباً</span>}
              </span>
            </button>
          )}

          {/* Cash Balance Counter */}
          <div
            onClick={() => setActiveTab('treasury')}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-800 border border-slate-700/80 cursor-pointer hover:border-emerald-500/50 transition group"
          >
            <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 group-hover:scale-110 transition">
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-400">الرصيد المتاح بالخزينة</div>
              <div className="text-sm font-bold text-emerald-400 dir-ltr text-right">
                {formatCurrency(cashBalance)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-800/80 overflow-x-auto scrollbar-none">
        <nav className="flex space-x-1 space-x-reverse min-w-max py-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {item.id === 'collection' && overdueCount > 0 && (
                  <span className="mr-1 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                    {overdueCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
