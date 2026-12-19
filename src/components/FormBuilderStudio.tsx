import React, { useMemo, useState } from 'react';
import {
  LinkedGoogleForm,
  QuestionType,
  SurveyQuestion,
  SurveyTemplate,
} from '../types/survey';
import { AZAL_LOGO_PATH } from '../data/azalSurveyTemplate';
import { buildBatchUpdateRequestsFromTemplate } from '../services/googleFormsApi';

interface FormBuilderStudioProps {
  template: SurveyTemplate;
  onChangeTemplate: (next: SurveyTemplate) => void;
  activeForm: LinkedGoogleForm | null;
  isPublishing: boolean;
  publishSuccessBanner: {
    form: LinkedGoogleForm;
    totalQuestions: number;
    totalSections: number;
    action: 'created' | 'updated';
  } | null;
  onRequestPublishNew: () => void;
  onRequestUpdateActive: () => void;
  onRequestResetTemplate: () => void;
  onExportCsv: () => void;
  onNavigateResponses: () => void;
  onNavigatePreview: () => void;
}

const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  text: 'نص قصير',
  multiline: 'فقرة نصية',
  select_one: 'اختيار واحد',
  dropdown: 'قائمة منسدلة',
  select_multiple: 'اختيار متعدد',
  integer: 'رقم صحيح',
  date: 'تاريخ',
};

export const FormBuilderStudio: React.FC<FormBuilderStudioProps> = ({
  template,
  onChangeTemplate,
  activeForm,
  isPublishing,
  publishSuccessBanner,
  onRequestPublishNew,
  onRequestUpdateActive,
  onRequestResetTemplate,
  onExportCsv,
  onNavigateResponses,
  onNavigatePreview,
}) => {
  const [selectedSectionId, setSelectedSectionId] = useState<string>(
    template.sections[0]?.id || 'respondent_info'
  );
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [newChoiceDraft, setNewChoiceDraft] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [logoError, setLogoError] = useState<boolean>(false);
  const [showAddQuestionForm, setShowAddQuestionForm] = useState<boolean>(false);
  const [newQuestionLabel, setNewQuestionLabel] = useState<string>('');
  const [newQuestionType, setNewQuestionType] = useState<QuestionType>('text');
  const [newQuestionHint, setNewQuestionHint] = useState<string>('');
  const [newQuestionRequired, setNewQuestionRequired] = useState<boolean>(false);

  const selectedSection = useMemo(
    () =>
      template.sections.find((s) => s.id === selectedSectionId) ||
      template.sections[0],
    [template.sections, selectedSectionId]
  );

  const publishStats = useMemo(
    () => buildBatchUpdateRequestsFromTemplate(template),
    [template]
  );

  const totalBaseQuestions = useMemo(
    () => template.sections.reduce((acc, s) => acc + s.questions.length, 0),
    [template.sections]
  );

  const handleCopyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const updateQuestion = (
    sectionId: string,
    questionId: string,
    updater: (q: SurveyQuestion) => SurveyQuestion
  ) => {
    onChangeTemplate({
      ...template,
      sections: template.sections.map((section) =>
        section.id !== sectionId
          ? section
          : {
              ...section,
              questions: section.questions.map((q) =>
                q.id === questionId ? updater(q) : q
              ),
            }
      ),
    });
  };

  const deleteQuestion = (sectionId: string, questionId: string) => {
    onChangeTemplate({
      ...template,
      sections: template.sections.map((section) =>
        section.id !== sectionId
          ? section
          : {
              ...section,
              questions: section.questions.filter((q) => q.id !== questionId),
            }
      ),
    });
    if (editingQuestionId === questionId) {
      setEditingQuestionId(null);
    }
  };

  const handleAddQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSection || !newQuestionLabel.trim()) return;

    const cleanId = `custom_${Date.now()}`;
    const nextQ: SurveyQuestion = {
      id: cleanId,
      name: cleanId,
      type: newQuestionType,
      label: newQuestionLabel.trim(),
      hint: newQuestionHint.trim() || undefined,
      required: newQuestionRequired,
      choices:
        newQuestionType === 'select_one' ||
        newQuestionType === 'dropdown' ||
        newQuestionType === 'select_multiple'
          ? [
              { value: 'opt_1', label: 'الخيار الأول' },
              { value: 'opt_2', label: 'الخيار الثاني' },
            ]
          : undefined,
    };

    onChangeTemplate({
      ...template,
      sections: template.sections.map((sec) =>
        sec.id === selectedSection.id
          ? { ...sec, questions: [...sec.questions, nextQ] }
          : sec
      ),
    });

    setNewQuestionLabel('');
    setNewQuestionHint('');
    setNewQuestionType('text');
    setNewQuestionRequired(false);
    setShowAddQuestionForm(false);
    setEditingQuestionId(cleanId);
  };

  return (
    <div className="space-y-8">
      {/* Live Publish Confirmation Banner */}
      {publishSuccessBanner && (
        <section className="rounded-lg border border-green-300 bg-green-50 p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#166534]">
                ✅{' '}
                {publishSuccessBanner.action === 'created'
                  ? 'تم إنشاء ونشر الاستبيان بنجاح على Google Forms'
                  : 'تم تحديث النموذج المرتبط بنجاح على Google Forms'}
              </h2>
              <p className="mt-1 text-sm text-green-900">
                {publishSuccessBanner.form.title} ·{' '}
                <span className="tabular-nums">
                  {publishSuccessBanner.totalSections} أقسام
                </span>{' '}
                ·{' '}
                <span className="tabular-nums">
                  {publishSuccessBanner.totalQuestions} سؤالاً
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleCopyLink(publishSuccessBanner.form.responderUri)}
                className="rounded-md bg-[#15803D] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#166534] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedLink ? '✓ تم نسخ رابط الاستبيان' : '📋 نسخ رابط تعبئة الموظفين'}
              </button>
              <a
                href={publishSuccessBanner.form.editUri}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-md border border-green-700 bg-white px-4 py-2 text-sm font-semibold text-[#166534] transition-colors hover:bg-green-100 whitespace-nowrap shrink-0"
              >
                🔗 فتح في Google Forms
              </a>
              <button
                type="button"
                onClick={onNavigateResponses}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                📊 متابعة الاستجابات
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Official Institutional Header & Global Form Settings */}
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between border-b border-slate-200 pb-6">
          <div className="flex items-center gap-5">
            {!logoError ? (
              <img
                src={AZAL_LOGO_PATH}
                alt="شعار مستشفى آزال النموذجي"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-16 w-auto rounded border border-slate-200 bg-white p-1.5 object-contain shrink-0"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded border border-slate-200 bg-slate-50 text-2xl shrink-0">
                🏥
              </div>
            )}
            <div>
              <p className="text-xs font-medium text-slate-500">
                إعداد نموذج Google Forms · <span className="tabular-nums">{totalBaseQuestions}</span> سؤالاً أساسياً ·{' '}
                <span className="tabular-nums">{publishStats.totalQuestions}</span> سؤالاً عند النشر
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold text-[#0D1B4C]">
                استوديو تصميم ونشر استبيان 2027
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onNavigatePreview}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              👁️ معاينة وطباعة
            </button>
            <button
              type="button"
              onClick={onExportCsv}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              📥 تصدير XLSForm
            </button>
            {activeForm && (
              <button
                type="button"
                disabled={isPublishing}
                onClick={onRequestUpdateActive}
                className="rounded-md border border-[#0D1B4C] bg-white px-4 py-2 text-sm font-semibold text-[#0D1B4C] transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                🔄 تحديث النموذج المرتبط
              </button>
            )}
            <button
              type="button"
              disabled={isPublishing}
              onClick={onRequestPublishNew}
              className="rounded-md bg-[#0D1B4C] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#172B6B] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPublishing ? 'جاري النشر...' : '🚀 نشر إلى Google Forms'}
            </button>
          </div>
        </div>

        {/* Form Metadata Inputs */}
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div>
              <label
                htmlFor="survey-title-input"
                className="block text-xs font-semibold text-slate-700"
              >
                عنوان الاستبيان الرسمي (يظهر للموظفين في Google Forms)
              </label>
              <input
                id="survey-title-input"
                type="text"
                value={template.title}
                onChange={(e) =>
                  onChangeTemplate({ ...template, title: e.target.value })
                }
                className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0D1B4C] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="survey-desc-input"
                className="block text-xs font-semibold text-slate-700"
              >
                الرسالة التعريفية والهدف من الاستبيان
              </label>
              <textarea
                id="survey-desc-input"
                rows={3}
                value={template.description}
                onChange={(e) =>
                  onChangeTemplate({ ...template, description: e.target.value })
                }
                className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-[#0D1B4C] focus:outline-none"
              />
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between rounded-md border border-slate-200 bg-slate-50 p-5">
            <div>
              <h3 className="text-sm font-bold text-[#0D1B4C]">
                إعداد البرامج التدريبية المتكررة في Google Forms
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                بما أن القسم الثالث يتيح للأقسام اقتراح أكثر من برنامج تدريبي، حدد عدد نماذج البرامج التي سيُولّدها التطبيق داخل Google Forms (البرنامج الأول إلزامي وما يليه اختياري).
              </p>

              <div className="mt-4 flex items-center gap-1 rounded-md border border-slate-200 bg-white p-1">
                {[1, 2, 3].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() =>
                      onChangeTemplate({
                        ...template,
                        programSlotsForGoogleForm: count,
                      })
                    }
                    className={`flex-1 rounded px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      template.programSlotsForGoogleForm === count
                        ? 'bg-[#0D1B4C] text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {count === 1
                      ? 'برنامج واحد'
                      : count === 2
                        ? 'برنامجان (موصى به)'
                        : '3 برامج'}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 text-xs text-slate-600">
              <span>
                إجمالي صفحات Google Forms:{' '}
                <strong className="font-semibold text-slate-900 tabular-nums">
                  {publishStats.totalSections}
                </strong>
              </span>
              <button
                type="button"
                onClick={onRequestResetTemplate}
                className="font-medium text-slate-600 underline-offset-4 hover:text-[#DC2626] hover:underline whitespace-nowrap cursor-pointer"
              >
                استعادة القالب الرسمي
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section Tabs & Question Inspector */}
      <section className="rounded-lg border border-slate-200 bg-white">
        {/* Interactive Section Selector */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50 px-4 py-3">
          {template.sections.map((section) => {
            const isActive = section.id === selectedSection?.id;
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => {
                  setSelectedSectionId(section.id);
                  setEditingQuestionId(null);
                  setShowAddQuestionForm(false);
                }}
                className={`rounded-md px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#0D1B4C] border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {section.code}. {section.title.replace(/^القسم [^:]+:\s*/, '')}{' '}
                <span className="text-xs font-normal text-slate-400 tabular-nums">
                  ({section.questions.length})
                </span>
              </button>
            );
          })}
        </div>

        {selectedSection && (
          <div className="p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-5 border-b border-slate-200">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0D1B4C]">
                  {selectedSection.title}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {selectedSection.description}
                </p>
                {selectedSection.isRepeatable && selectedSection.repeatNote && (
                  <p className="mt-2 text-xs font-medium text-[#15803D]">
                    📌 {selectedSection.repeatNote}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowAddQuestionForm((v) => !v)}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {showAddQuestionForm ? 'إغلاق الإضافة' : '➕ إضافة سؤال مخصص'}
              </button>
            </div>

            {/* Add Custom Question Inline Panel */}
            {showAddQuestionForm && (
              <form
                onSubmit={handleAddQuestion}
                className="mt-5 rounded-md border border-slate-300 bg-slate-50 p-5 space-y-4"
              >
                <h3 className="text-sm font-bold text-[#0D1B4C]">
                  إضافة سؤال جديد إلى {selectedSection.title}
                </h3>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                  <div className="md:col-span-6">
                    <label className="block text-xs font-semibold text-slate-700">
                      نص السؤال *
                    </label>
                    <input
                      type="text"
                      required
                      value={newQuestionLabel}
                      onChange={(e) => setNewQuestionLabel(e.target.value)}
                      placeholder="مثال: هل يتوفر مدرب داخلي في القسم؟"
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0D1B4C] focus:outline-none"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-xs font-semibold text-slate-700">
                      نوع الحقل
                    </label>
                    <select
                      value={newQuestionType}
                      onChange={(e) =>
                        setNewQuestionType(e.target.value as QuestionType)
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0D1B4C] focus:outline-none"
                    >
                      {Object.entries(QUESTION_TYPE_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-3 flex items-end">
                    <label className="flex items-center gap-2 text-sm text-slate-700 pb-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newQuestionRequired}
                        onChange={(e) => setNewQuestionRequired(e.target.checked)}
                        className="h-4 w-4 accent-[#0D1B4C]"
                      />
                      حقل إلزامي
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    نص إرشادي مساعد (اختياري)
                  </label>
                  <input
                    type="text"
                    value={newQuestionHint}
                    onChange={(e) => setNewQuestionHint(e.target.value)}
                    placeholder="إرشاد قصير يوضح للموظف كيفية الإجابة."
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0D1B4C] focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAddQuestionForm(false)}
                    className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="rounded-md bg-[#15803D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#166534] cursor-pointer"
                  >
                    حفظ السؤال
                  </button>
                </div>
              </form>
            )}

            {/* Clean Hairline Question List (No Nested Cards) */}
            <div className="divide-y divide-slate-200 mt-2">
              {selectedSection.questions.map((question, idx) => {
                const isEditing = editingQuestionId === question.id;
                const hasChoices =
                  question.type === 'select_one' ||
                  question.type === 'dropdown' ||
                  question.type === 'select_multiple';

                return (
                  <div key={question.id} className="py-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-mono-num text-xs font-medium text-slate-400">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <h3 className="text-sm font-bold text-slate-900">
                            {question.label}
                            {question.required && (
                              <span className="mr-1 text-[#DC2626]" aria-label="إلزامي">
                                *
                              </span>
                            )}
                          </h3>
                        </div>

                        {question.hint && (
                          <p className="mt-1 pr-6 text-xs text-slate-500">
                            {question.hint}
                          </p>
                        )}

                        <div className="mt-2 pr-6 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>{QUESTION_TYPE_LABELS[question.type]}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num text-slate-400">
                            {question.name}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              question.required
                                ? 'font-medium text-[#0D1B4C]'
                                : 'text-slate-500'
                            }
                          >
                            {question.required ? 'إلزامي' : 'اختياري'}
                          </span>
                          {question.relevant && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#15803D]">
                                شرطي عند اختيار "أخرى"
                              </span>
                            </>
                          )}
                          {hasChoices && question.choices && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                {question.choices.length} خيارات
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 pr-6 sm:pr-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingQuestionId(isEditing ? null : question.id);
                            setNewChoiceDraft('');
                          }}
                          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                        >
                          {isEditing ? 'إنهاء التعديل' : '✏️ تعديل'}
                        </button>
                        {question.id.startsWith('custom_') && (
                          <button
                            type="button"
                            onClick={() =>
                              deleteQuestion(selectedSection.id, question.id)
                            }
                            className="rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-red-50 whitespace-nowrap cursor-pointer"
                          >
                            🗑️ حذف
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Expanded Editor */}
                    {isEditing && (
                      <div className="mt-4 mr-6 rounded-md border border-slate-200 bg-slate-50 p-4 space-y-4">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                          <div className="md:col-span-7">
                            <label className="block text-xs font-semibold text-slate-700">
                              نص السؤال
                            </label>
                            <input
                              type="text"
                              value={question.label}
                              onChange={(e) =>
                                updateQuestion(selectedSection.id, question.id, (q) => ({
                                  ...q,
                                  label: e.target.value,
                                }))
                              }
                              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0D1B4C] focus:outline-none"
                            />
                          </div>
                          <div className="md:col-span-3">
                            <label className="block text-xs font-semibold text-slate-700">
                              نوع السؤال
                            </label>
                            <select
                              value={question.type}
                              onChange={(e) => {
                                const nextType = e.target.value as QuestionType;
                                updateQuestion(selectedSection.id, question.id, (q) => ({
                                  ...q,
                                  type: nextType,
                                  choices:
                                    (nextType === 'select_one' ||
                                      nextType === 'dropdown' ||
                                      nextType === 'select_multiple') &&
                                    !q.choices?.length
                                      ? [
                                          { value: 'opt_1', label: 'الخيار الأول' },
                                          { value: 'opt_2', label: 'الخيار الثاني' },
                                        ]
                                      : q.choices,
                                }));
                              }}
                              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0D1B4C] focus:outline-none"
                            >
                              {Object.entries(QUESTION_TYPE_LABELS).map(([k, v]) => (
                                <option key={k} value={k}>
                                  {v}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="md:col-span-2 flex items-end pb-2">
                            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={question.required}
                                onChange={(e) =>
                                  updateQuestion(selectedSection.id, question.id, (q) => ({
                                    ...q,
                                    required: e.target.checked,
                                  }))
                                }
                                className="h-4 w-4 accent-[#0D1B4C]"
                              />
                              إلزامي
                            </label>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            النص الإرشادي (Hint)
                          </label>
                          <input
                            type="text"
                            value={question.hint || ''}
                            onChange={(e) =>
                              updateQuestion(selectedSection.id, question.id, (q) => ({
                                ...q,
                                hint: e.target.value || undefined,
                              }))
                            }
                            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0D1B4C] focus:outline-none"
                          />
                        </div>

                        {hasChoices && (
                          <div>
                            <p className="text-xs font-semibold text-slate-700 mb-2">
                              خيارات الإجابة
                            </p>
                            <div className="space-y-2">
                              {(question.choices || []).map((choice, cIdx) => (
                                <div
                                  key={`${choice.value}_${cIdx}`}
                                  className="flex items-center gap-2"
                                >
                                  <span className="font-mono-num text-xs text-slate-400 w-5">
                                    {cIdx + 1}.
                                  </span>
                                  <input
                                    type="text"
                                    value={choice.label}
                                    onChange={(e) =>
                                      updateQuestion(
                                        selectedSection.id,
                                        question.id,
                                        (q) => ({
                                          ...q,
                                          choices: (q.choices || []).map((c, idx2) =>
                                            idx2 === cIdx
                                              ? { ...c, label: e.target.value }
                                              : c
                                          ),
                                        })
                                      )
                                    }
                                    className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-[#0D1B4C] focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    disabled={(question.choices?.length || 0) <= 1}
                                    onClick={() =>
                                      updateQuestion(
                                        selectedSection.id,
                                        question.id,
                                        (q) => ({
                                          ...q,
                                          choices: (q.choices || []).filter(
                                            (_, idx2) => idx2 !== cIdx
                                          ),
                                        })
                                      )
                                    }
                                    className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-600 hover:border-red-300 hover:text-[#DC2626] disabled:opacity-40 cursor-pointer"
                                    title="حذف الخيار"
                                  >
                                    ✕
                                  </button>
                                </div>
                              ))}
                            </div>

                            <div className="mt-3 flex items-center gap-2">
                              <input
                                type="text"
                                value={newChoiceDraft}
                                onChange={(e) => setNewChoiceDraft(e.target.value)}
                                placeholder="أضف خياراً جديداً..."
                                className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-[#0D1B4C] focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (!newChoiceDraft.trim()) return;
                                  updateQuestion(
                                    selectedSection.id,
                                    question.id,
                                    (q) => ({
                                      ...q,
                                      choices: [
                                        ...(q.choices || []),
                                        {
                                          value: `opt_${Date.now()}`,
                                          label: newChoiceDraft.trim(),
                                        },
                                      ],
                                    })
                                  );
                                  setNewChoiceDraft('');
                                }}
                                className="rounded-md bg-[#0D1B4C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#172B6B] whitespace-nowrap cursor-pointer"
                              >
                                + إضافة خيار
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
