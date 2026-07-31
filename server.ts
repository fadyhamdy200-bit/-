import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize Gemini AI SDK
  const aiKey = process.env.GEMINI_API_KEY;
  const ai = aiKey
    ? new GoogleGenAI({
        apiKey: aiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      })
    : null;

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      system: 'Tayseer Installment System Backend',
      hasGeminiKey: Boolean(aiKey),
    });
  });

  // AI Route 1: Customer Credit Evaluation & Smart Recommendation
  app.post('/api/ai/credit-eval', async (req, res) => {
    try {
      const { customerName, phone, totalLoans, totalPaidAmount, totalOverdueAmount, overdueCount, paidOnTimeCount } = req.body;

      if (!ai) {
        // Fallback rule-based recommendation if key is missing
        const totalInst = (paidOnTimeCount || 0) + (overdueCount || 0);
        const score = totalInst > 0 ? Math.round(((paidOnTimeCount || 0) / totalInst) * 100) : 100;
        let recommendation: 'RECOMMENDED' | 'CONDITIONAL' | 'NOT_RECOMMENDED' = 'RECOMMENDED';
        let title = 'ينصح بتجديد التمويل';
        let text = `العميل سدد ${paidOnTimeCount || 0} أقساط بانتظام. نسبة الالتزام ${score}%.`;

        if (overdueCount > 2 || totalOverdueAmount > 5000) {
          recommendation = 'NOT_RECOMMENDED';
          title = 'تحذير: لا ينصح بتمويل جديد (عالي المخاطر)';
          text = `العميل لديه ${overdueCount} أقساط متأخرة بإجمالي ${totalOverdueAmount} ج.م. يُفضل تسوية المتأخرات أولاً.`;
        } else if (overdueCount > 0) {
          recommendation = 'CONDITIONAL';
          title = 'موافقة بمحاذير وطلب ضامن إضافي';
          text = `العميل لديه تأخيرات طفيفة (${overdueCount} أقساط). يُقترح طلب ضامن إضافي أو خفض فترة التقسيط.`;
        }

        return res.json({
          commitmentScore: score,
          ratingLabel: score >= 90 ? 'ممتاز (التزام تام)' : score >= 70 ? 'جيد (تأخيرات طفيفة)' : 'عالي المخاطر',
          recommendation,
          recommendationTitle: title,
          analysisText: text,
          riskFactors: overdueCount > 0 ? [`تأخير في ${overdueCount} أقساط مسجلة`] : ['لا توجد مؤشرات خطر حالية'],
          suggestedMaxLimit: score >= 90 ? 50000 : score >= 70 ? 25000 : 0,
        });
      }

      const prompt = `
أنت مستشار ائتماني ومحلل مخاطر مالي متخصص لشركة تقسيط مبيعات.
قم بتحليل سجل العميل التالي وتقديم تقييم دقيق باللغة العربية:
اسم العميل: ${customerName}
رقم الهاتف: ${phone}
عدد عمليات التمويل السابقة: ${totalLoans}
إجمالي الأقساط المسددة بانتظام: ${paidOnTimeCount}
عدد الأقساط المتأخرة حالياً: ${overdueCount}
إجمالي مبالغ المتأخرات: ${totalOverdueAmount} جنيه
إجمالي المبالغ المسددة: ${totalPaidAmount} جنيه

قم بتقديم النتيجة بصيغة JSON مطابقة للشكل التالي:
{
  "commitmentScore": رقم من 0 إلى 100 يمثل درجة الالتزام,
  "ratingLabel": "نص قصير مثل: ممتاز (التزام تام) أو جيد جداً أو عالي المخاطر",
  "recommendation": إحدى القيم الثلاثة التالية فقط: "RECOMMENDED" أو "CONDITIONAL" أو "NOT_RECOMMENDED",
  "recommendationTitle": "عنوان التوصية الرئيسي باللغة العربية",
  "analysisText": "تحليل تفصيلي ومبسط لوضع العميل المالي ونصيحة لاتخاذ القرار بخصوص منحه تمويل جديد أم لا",
  "riskFactors": ["قائمة بعوامل الخطر أو النقاط الإيجابية"],
  "suggestedMaxLimit": الحد الأقصى المقترح لمبلغ التمويل الجديد بالجنيه (مثلاً 30000)
}
`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              commitmentScore: { type: Type.NUMBER },
              ratingLabel: { type: Type.STRING },
              recommendation: { type: Type.STRING },
              recommendationTitle: { type: Type.STRING },
              analysisText: { type: Type.STRING },
              riskFactors: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              suggestedMaxLimit: { type: Type.NUMBER },
            },
            required: ['commitmentScore', 'ratingLabel', 'recommendation', 'recommendationTitle', 'analysisText', 'riskFactors', 'suggestedMaxLimit'],
          },
        },
      });

      const result = JSON.parse(response.text || '{}');
      return res.json(result);
    } catch (err) {
      console.error('Error in credit eval endpoint:', err);
      return res.status(500).json({ error: 'Failed to perform AI credit evaluation' });
    }
  });

  // AI Route 2: Generate Customized WhatsApp / SMS Reminder Message
  app.post('/api/ai/reminder-text', async (req, res) => {
    try {
      const { customerName, productName, installmentAmount, dueDate, overdueDays, tone } = req.body;

      if (!ai) {
        const msg = overdueDays > 0
          ? `السلام عليكم أ/ ${customerName}، نود تذكيركم بلطف بحلول موعد قسط (${productName}) بمبلغ ${installmentAmount} ج.م المتأخر منذ ${overdueDays} يوم بتاريخ ${dueDate}. يرجى التكرم بالسداد لحفظ السجل الائتماني الممتاز. شكراً لتعاونكم.`
          : `السلام عليكم أ/ ${customerName}، تذكير بموعد استحقاق قسط (${productName}) القادم بمبلغ ${installmentAmount} ج.م بتاريخ ${dueDate}. نتمنى لكم يوماً سعيداً.`;
        return res.json({ message: msg });
      }

      const prompt = `
أنت مسؤول تحصيل وخدمة عملاء لشركة تقسيط رفيعة المستوى.
اكتب رسالة واتساب قصيرة وودية ومحترفة جداً باللغة العربية للعميل بالتفاصيل التالية:
اسم العميل: ${customerName}
السلعة/المنتج: ${productName}
مبلغ القسط: ${installmentAmount} جنيه
تاريخ الاستحقاق: ${dueDate}
عدد أيام التأخير: ${overdueDays} يوم (${overdueDays > 0 ? 'مستحق متأخر' : 'تذكير قبل الموعد'})
أسلوب الرسالة المطلوب: ${tone === 'firm' ? 'حازم ومباشر ومحترم' : 'ودي ومهذب جداً'}

اجعل الرسالة جاهزة للإرسال مباشرة على الواتساب شاملاً تحية، التفاصيل، ورابط أو طريقة التواصل والسداد.
`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt,
      });

      return res.json({ message: response.text?.trim() || '' });
    } catch (err) {
      console.error('Error in reminder text endpoint:', err);
      return res.status(500).json({ error: 'Failed to generate reminder message' });
    }
  });

  // Serve Vite app in dev or built static files in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Tayseer System] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
