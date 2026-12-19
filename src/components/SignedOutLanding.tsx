import React, { useState } from 'react';
import { AZAL_LOGO_PATH } from '../data/azalSurveyTemplate';

interface SignedOutLandingProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
}

export const SignedOutLanding: React.FC<SignedOutLandingProps> = ({
  onSignIn,
  isSigningIn,
  notice,
}) => {
  const [logoError, setLogoError] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <span className="font-display text-lg font-bold text-[#0D1B4C] whitespace-nowrap shrink-0">
            مستشفى آزال النموذجي
          </span>
          <span className="hidden sm:inline text-sm text-slate-500 whitespace-nowrap shrink-0">
            إدارة التدريب والتعليم المستمر · خطة 2027
          </span>
          <button
            type="button"
            onClick={onSignIn}
            disabled={isSigningIn}
            className="rounded-md bg-[#0D1B4C] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#172B6B] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isSigningIn ? 'جاري الاتصال...' : 'تسجيل الدخول'}
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-12 lg:py-16">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          {/* Primary Institutional Anchor */}
          <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-8 lg:col-span-7">
            <div>
              <div className="mb-8 flex items-center justify-center rounded-md border border-slate-200 bg-white p-5">
                {!logoError ? (
                  <img
                    src={AZAL_LOGO_PATH}
                    alt="شعار مستشفى آزال النموذجي — التدريب والتعليم المستمر"
                    referrerPolicy="no-referrer"
                    onError={() => setLogoError(true)}
                    className="max-h-32 w-auto object-contain"
                  />
                ) : (
                  <div className="py-4 text-center">
                    <p className="font-display text-xl font-bold text-[#0D1B4C]">
                      الجمهورية اليمنية — مستشفى آزال النموذجي
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#15803D]">
                      التدريب والتعليم المستمر (CME)
                    </p>
                  </div>
                )}
              </div>

              <p className="text-xs font-medium text-slate-500">
                منصة حصر وتحليل الاحتياجات التدريبية · 2027 · Google Forms
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold leading-snug text-[#0D1B4C] sm:text-4xl">
                استبيان الاحتياجات التدريبية لموظفي مستشفى آزال النموذجي
              </h1>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                بيئة عمل متكاملة لإعداد ومراجعة ونشر استبيان الاحتياجات التدريبية لعام 2027 مباشرة على{' '}
                <strong className="font-semibold text-slate-900">Google Forms</strong>، مع استقبال وقراءة وتحليل الاستجابات الواردة من الإدارات والأقسام الطبية والإدارية بدقة واحترافية.
              </p>
            </div>

            <div className="mt-8 border-t border-slate-200 pt-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={isSigningIn}
                  className="gsi-material-button"
                >
                  <div className="gsi-material-button-content-wrapper">
                    <div className="gsi-material-button-icon">
                      <svg
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 48 48"
                        style={{ display: 'block' }}
                      >
                        <path
                          fill="#EA4335"
                          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                        ></path>
                        <path
                          fill="#4285F4"
                          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                        ></path>
                        <path
                          fill="#FBBC05"
                          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                        ></path>
                        <path
                          fill="#34A853"
                          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                        ></path>
                        <path fill="none" d="M0 0h48v48H0z"></path>
                      </svg>
                    </div>
                    <span className="gsi-material-button-contents">
                      {isSigningIn ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول باستخدام Google'}
                    </span>
                  </div>
                </button>
                <p className="text-xs leading-relaxed text-slate-500">
                  يصل التطبيق إلى خدمة Google Forms فقط بعد منحك الإذن المباشر.
                </p>
              </div>

              {notice && (
                <div
                  role="alert"
                  className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  ⚠️ {notice}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Official Survey Structure Overview */}
          <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-8 lg:col-span-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0D1B4C]">
                مكونات استبيان 2027 المعتمد
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                مبني بالكامل على هيكل XLSForm الرسمي لمستشفى آزال النموذجي.
              </p>

              <ol className="mt-6 divide-y divide-slate-200">
                <li className="py-4 first:pt-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      01. البيانات التعريفية
                    </h3>
                    <span className="text-xs text-slate-500 tabular-nums">7 حقول</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    مقدم الطلب، المسمى الوظيفي، الإدارة والقسم/الوحدة، والبريد الرسمي ورقم التواصل.
                  </p>
                </li>
                <li className="py-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      02. الأهداف والفجوات التدريبية
                    </h3>
                    <span className="text-xs text-slate-500 tabular-nums">7 حقول</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    أهداف الإدارة لعام 2027، الكفاءات المطلوبة، قياس الفجوة بين المستوى الحالي والمستهدف وأسباب الحاجة.
                  </p>
                </li>
                <li className="py-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      03. البرامج التدريبية المقترحة
                    </h3>
                    <span className="text-xs text-slate-500 tabular-nums">14 حقلاً متكرراً</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    اسم البرنامج، الهدف، الفئات المستهدفة، عدد المستفيدين، نوع التدريب والمدة، الأولوية، والأثر ومؤشرات القياس.
                  </p>
                </li>
                <li className="py-4 last:pb-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      04. الملاحظات والاعتماد الداخلي
                    </h3>
                    <span className="text-xs text-slate-500 tabular-nums">3 حقول</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    الملاحظات الإضافية واسم رئيس القسم أو مدير الإدارة وتاريخ مراجعة الاحتياج.
                  </p>
                </li>
              </ol>
            </div>

            <div className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
              <strong className="font-semibold text-[#15803D]">ماذا يتيح تسجيل الدخول؟</strong>
              <span className="block mt-1">
                إنشاء نموذج Google Forms جاهز للمشاركة خلال ثوانٍ، ربط النماذج القائمة، استعراض الاستجابات الحية وتحليلات الأقسام، وتصدير نسخة ورقية رسمية للطباعة أو ملف CSV.
              </span>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs text-slate-500">
          <span>مستشفى آزال النموذجي — إدارة التدريب والتعليم المستمر (CME)</span>
          <span>استبيان الاحتياجات التدريبية لعام 2027</span>
        </div>
      </footer>
    </div>
  );
};
