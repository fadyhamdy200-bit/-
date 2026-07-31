import React, { useState } from 'react';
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
  Menu,
  X,
  ChevronLeft,
  ShieldAlert,
} from 'lucide-react';
import { formatCurrency } from '../lib/formatters';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  cashBalance: number;
  overdueCount: number;
  dueSoonCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  cashBalance,
  overdueCount,
  dueSoonCount,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { id: 'dashboard', label: 'الرئيسية والملخص', icon: LayoutDashboard },
    { id: 'register', label: 'تسجيل تقسيط جديد', icon: UserPlus },
    { id: 'collection', label: 'تحصيل الأقساط الشهرية', icon: Receipt, badge: overdueCount },
    { id: 'statement', label: 'كشف حساب عميل', icon: FileText },
    { id: 'profits', label: 'تقرير الأرباح والفوائد', icon: TrendingUp },
    { id: 'treasury', label: 'إدارة الخزينة ورأس المال', icon: Wallet },
    { id: 'calculator', label: 'حاسبة التقسيط (قبل الشراء)', icon: Calculator },
    { id: 'ai', label: 'مستشار الذكاء الاصطناعي', icon: Bot },
  ];

  const handleTabClick = (id: string) => {
    setActiveTab(id);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile Header Bar */}
      <div className="lg:hidden bg-slate-900 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-40 border-b border-slate-800 shadow-md">
        <div className="flex items-center gap-2.5" onClick={() => handleTabClick('dashboard')}>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center text-white shadow">
            <Building2 className="w-5 h-5" />
          </div>
          <span className="font-extrabold text-base tracking-tight text-white">شركة تيسير</span>
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white border border-slate-700"
          aria-label="القائمة الجانبية"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Backdrop overlay for mobile drawer */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      {/* Main Sidebar Component (RTL right-aligned) */}
      <aside
        className={`fixed top-0 bottom-0 z-50 w-72 bg-slate-900 border-l border-slate-800 text-slate-200 flex flex-col justify-between transition-all duration-300 ease-in-out ${
          mobileOpen ? 'right-0 shadow-2xl' : '-right-72 lg:right-0'
        }`}
      >
        <div className="flex flex-col h-full overflow-y-auto scrollbar-thin">
          {/* Company Brand Logo Section */}
          <div className="p-6 border-b border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => handleTabClick('dashboard')}>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center text-white shadow-lg shadow-emerald-950/50 shrink-0">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-lg font-black text-white leading-tight">شركة تيسير</h1>
                <p className="text-[11px] text-emerald-400 font-medium">إدارة التقسيط والفوائد</p>
              </div>
            </div>

            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden text-slate-400 hover:text-white p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links Group */}
          <div className="p-4 space-y-1.5 flex-1">
            <div className="px-3 py-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              القائمة الرئيسية
            </div>

            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabClick(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl font-bold text-xs transition-all ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950/40 border border-emerald-500/30'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>

                  {item.badge && item.badge > 0 ? (
                    <span className="bg-red-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-sm">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Bottom Widget: Treasury Balance & Alerts */}
          <div className="p-4 border-t border-slate-800/80 space-y-3 bg-slate-950/40">
            {/* Overdue alert badge if any */}
            {(overdueCount > 0 || dueSoonCount > 0) && (
              <button
                onClick={() => handleTabClick('collection')}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 hover:bg-amber-500/20 transition text-xs"
              >
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-400 animate-pulse" />
                  <span className="font-bold">التنبيهات العاجلة</span>
                </div>
                <span className="text-[10px] bg-amber-500 text-slate-950 px-2 py-0.5 rounded-md font-extrabold">
                  {overdueCount > 0 ? `${overdueCount} متأخر` : `${dueSoonCount} قريباً`}
                </span>
              </button>
            )}

            {/* Cash Balance Box */}
            <div
              onClick={() => handleTabClick('treasury')}
              className="p-3.5 rounded-xl bg-slate-800/90 border border-slate-700/80 cursor-pointer hover:border-emerald-500/50 transition group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400 font-medium">الرصيد المتاح بالخزينة</span>
                <Wallet className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition" />
              </div>
              <div className="text-base font-black text-emerald-400 dir-ltr text-right mt-1">
                {formatCurrency(cashBalance)}
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
