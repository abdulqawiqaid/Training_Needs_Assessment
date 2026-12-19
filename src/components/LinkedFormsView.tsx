import React, { useState } from 'react';
import { LinkedGoogleForm } from '../types/survey';

interface LinkedFormsViewProps {
  linkedForms: LinkedGoogleForm[];
  activeFormId: string | null;
  isLinking: boolean;
  linkError: string | null;
  onLinkExistingForm: (input: string) => Promise<void>;
  onSelectActiveForm: (formId: string) => void;
  onRequestUnlinkForm: (form: LinkedGoogleForm) => void;
  onNavigateResponses: (formId: string) => void;
  onNavigateBuilder: () => void;
}

export const LinkedFormsView: React.FC<LinkedFormsViewProps> = ({
  linkedForms,
  activeFormId,
  isLinking,
  linkError,
  onLinkExistingForm,
  onSelectActiveForm,
  onRequestUnlinkForm,
  onNavigateResponses,
  onNavigateBuilder,
}) => {
  const [formInput, setFormInput] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formInput.trim()) return;
    await onLinkExistingForm(formInput);
    setFormInput('');
  };

  const handleCopy = async (form: LinkedGoogleForm) => {
    try {
      await navigator.clipboard.writeText(form.responderUri);
      setCopiedId(form.formId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Link Existing Google Form Card */}
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h1 className="font-display text-xl font-bold text-[#0D1B4C]">
          إدارة نماذج Google Forms المرتبطة
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          يمكنك ربط أي نموذج Google Forms موجود مسبقاً عبر لصق رابط التحرير أو معرّف النموذج (Form ID) لعرض استجاباته وتحديث أسئلته من هنا.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center"
        >
          <input
            type="text"
            value={formInput}
            onChange={(e) => setFormInput(e.target.value)}
            placeholder="https://docs.google.com/forms/d/.../edit أو معرّف النموذج"
            dir="ltr"
            className="flex-1 rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-mono-num text-slate-900 focus:border-[#0D1B4C] focus:outline-none text-left"
          />
          <button
            type="submit"
            disabled={isLinking || !formInput.trim()}
            className="rounded-md bg-[#0D1B4C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#172B6B] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isLinking ? 'جاري التحقق والربط...' : '🔗 ربط النموذج'}
          </button>
        </form>

        {linkError && (
          <p role="alert" className="mt-3 text-xs font-medium text-[#DC2626]">
            ⚠️ {linkError}
          </p>
        )}
      </section>

      {/* Linked Forms List */}
      <section className="rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="font-display text-base font-bold text-[#0D1B4C]">
            النماذج المحفوظة في مساحة العمل ({linkedForms.length})
          </h2>
          <button
            type="button"
            onClick={onNavigateBuilder}
            className="text-xs font-semibold text-[#15803D] hover:underline whitespace-nowrap cursor-pointer"
          >
            ➕ إنشاء نموذج جديد من القالب
          </button>
        </div>

        {linkedForms.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            لم تقم بإنشاء أو ربط أي نموذج Google Forms بعد. ابدأ بإنشاء استبيان 2027 من «استوديو إعداد النموذج» أو الصق رابط نموذج قائم أعلاه.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {linkedForms.map((form) => {
              const isActive = form.formId === activeFormId;
              return (
                <div
                  key={form.formId}
                  className="flex flex-col gap-4 p-6 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-[#0D1B4C]">
                        {isActive ? 'النموذج النشط حالياً' : 'نموذج مرتبط'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{form.formId}</span>
                      {form.questionCount !== undefined && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {form.questionCount} سؤالاً
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1 font-display text-base font-bold text-slate-900 truncate">
                      {form.title}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => onSelectActiveForm(form.formId)}
                        className="rounded-md border border-[#0D1B4C] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0D1B4C] hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                      >
                        تعيين كنشط
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onNavigateResponses(form.formId)}
                      className="rounded-md bg-[#15803D] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#166534] whitespace-nowrap cursor-pointer"
                    >
                      📊 الاستجابات
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(form)}
                      className="rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                    >
                      {copiedId === form.formId ? '✓ تم النسخ' : '📋 نسخ الرابط'}
                    </button>
                    <a
                      href={form.editUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      🔗 تحرير
                    </a>
                    <button
                      type="button"
                      onClick={() => onRequestUnlinkForm(form)}
                      className="rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-[#DC2626] hover:bg-red-50 whitespace-nowrap cursor-pointer"
                    >
                      فصل
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
