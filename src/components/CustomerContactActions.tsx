import React from 'react';
import { Phone, MessageSquare, Send } from 'lucide-react';
import { Customer } from '../types';
import { getCleanEgyptianPhone } from '../lib/customerStatus';

interface CustomerContactActionsProps {
  customer: Customer;
  overdueMonths?: number;
  overdueAmount?: number;
  compact?: boolean;
}

export const CustomerContactActions: React.FC<CustomerContactActionsProps> = ({
  customer,
  overdueMonths = 0,
  overdueAmount = 0,
  compact = false,
}) => {
  const cleanPhone = customer.phone.replace(/\D/g, '');
  const waPhone = getCleanEgyptianPhone(customer.phone);

  const defaultMsg = overdueMonths > 0
    ? `السيد/ ${customer.name}، نود تذكيركم بوجود أقساط متأخرة بالسداد (${overdueMonths} شهر) بقيمة ${overdueAmount} ج.م لدى شركة تيسير للتقسيط. يرجى التواصل معنا لإتمام السداد.`
    : `السيد/ ${customer.name}، تحية طيبة من شركة تيسير لإدارة أقساط المبيعات. نتشرف بمتابعة حسابكم وسداد الأقساط الشهرية.`;

  const encodedSms = encodeURIComponent(defaultMsg);
  const encodedWa = encodeURIComponent(defaultMsg);

  if (compact) {
    return (
      <div className="flex items-center gap-1.5 dir-ltr">
        {/* Direct Call Button */}
        <a
          href={`tel:${cleanPhone}`}
          title="اتصال هاتفي مباشر بالعميل"
          className="p-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-lg transition text-xs font-bold flex items-center gap-1"
        >
          <Phone className="w-3.5 h-3.5" />
          <span className="hidden sm:inline dir-rtl">اتصال</span>
        </a>

        {/* Direct SMS Button */}
        <a
          href={`sms:${cleanPhone}?body=${encodedSms}`}
          title="إرسال رسالة نصية SMS"
          className="p-2 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-lg transition text-xs font-bold flex items-center gap-1"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span className="hidden sm:inline dir-rtl">SMS</span>
        </a>

        {/* WhatsApp Button */}
        <a
          href={`https://wa.me/${waPhone}?text=${encodedWa}`}
          target="_blank"
          rel="noopener noreferrer"
          title="إرسال رسالة واتساب"
          className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition text-xs font-bold flex items-center gap-1 shadow-xs"
        >
          <Send className="w-3.5 h-3.5" />
          <span className="hidden sm:inline dir-rtl">واتساب</span>
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Phone Call */}
      <a
        href={`tel:${cleanPhone}`}
        className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs"
      >
        <Phone className="w-4 h-4" />
        <span>اتصال هاتف فورياً ({customer.phone})</span>
      </a>

      {/* Direct SMS */}
      <a
        href={`sms:${cleanPhone}?body=${encodedSms}`}
        className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-xs"
      >
        <MessageSquare className="w-4 h-4" />
        <span>إرسال رسالة نصية (SMS)</span>
      </a>

      {/* WhatsApp */}
      <a
        href={`https://wa.me/${waPhone}?text=${encodedWa}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold transition shadow-xs"
      >
        <Send className="w-4 h-4" />
        <span>مراسلة عبر الواتساب</span>
      </a>
    </div>
  );
};
