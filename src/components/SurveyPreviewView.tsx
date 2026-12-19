import React, { useMemo, useState } from 'react';
import {
  LinkedGoogleForm,
  SurveyDraftAnswers,
  SurveyQuestion,
  SurveySection,
  SurveyTemplate,
  TrainingProgramDraft,
} from '../types/survey';
import {
  AZAL_LOGO_PATH,
  createEmptyProgramDraft,
  createInitialDraftAnswers,
} from '../data/azalSurveyTemplate';

interface SurveyPreviewViewProps {
  template: SurveyTemplate;
  activeForm: LinkedGoogleForm | null;
  onExportCsv: () => void;
}

const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export const SurveyPreviewView: React.FC<SurveyPreviewViewProps> = ({
  template,
  activeForm,
  onExportCsv,
}) => {
  const [mode, setMode] = useState<'interactive' | 'printable'>('interactive');
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [draft, setDraft] = useState<SurveyDraftAnswers>(() =>
    createInitialDraftAnswers()
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedSummary, setSubmittedSummary] = useState<boolean>(false);
  const [logoError, setLogoError] = useState<boolean>(false);

  const currentSection: SurveySection | undefined = template.sections[stepIndex];

  const isQuestionVisible = (
    q: SurveyQuestion,
    values: Record<string, string | string[]>
  ): boolean => {
    if (!q.relevant) return true;
    const depVal = values[q.relevant.field];
    if (q.relevant.operator === 'equals') {
      return depVal === q.relevant.value;
    }
    if (q.relevant.operator === 'includes') {
      return Array.isArray(depVal) && depVal.includes(q.relevant.value);
    }
    return true;
  };

  const getFlatDraftMap = (): Record<string, string | string[]> => ({
    respondent_name: draft.respondent_name,
    job_title: draft.job_title,
    department: draft.department,
    department_other: draft.department_other,
    section_name: draft.section_name,
    email: draft.email,
    phone: draft.phone,
    department_goals: draft.department_goals,
    required_competencies: draft.required_competencies,
    other_competency: draft.other_competency,
    current_level: draft.current_level,
    target_level: draft.target_level,
    need_reasons: draft.need_reasons,
    other_need_reason: draft.other_need_reason,
    additional_notes: draft.additional_notes,
    prepared_by: draft.prepared_by,
    review_date: draft.review_date,
  });

  const setRootField = (field: string, value: string | string[]) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const copy = { ...prev };
      delete copy[field];
      return copy;
    });
  };

  const setProgramField = (
    programIndex: number,
    field: keyof TrainingProgramDraft,
    value: string | string[]
  ) => {
    setDraft((prev) => ({
      ...prev,
      training_programs: prev.training_programs.map((p, i) =>
        i === programIndex ? { ...p, [field]: value } : p
      ),
    }));
    const errKey = `prog_${programIndex}_${field}`;
    setErrors((prev) => {
      if (!prev[errKey]) return prev;
      const copy = { ...prev };
      delete copy[errKey];
      return copy;
    });
  };

  const validateSection = (section: SurveySection): boolean => {
    const nextErrors: Record<string, string> = {};

    if (section.isRepeatable) {
      draft.training_programs.forEach((prog, pIdx) => {
        const progMap = prog as unknown as Record<string, string | string[]>;
        for (const q of section.questions) {
          if (!isQuestionVisible(q, progMap)) continue;
          const val = progMap[q.name];
          const errKey = `prog_${pIdx}_${q.name}`;

          if (q.required) {
            if (Array.isArray(val) ? val.length === 0 : !String(val || '').trim()) {
              nextErrors[errKey] = 'هذا الحقل إلزامي.';
              continue;
            }
          }
          if (q.type === 'integer' && String(val || '').trim()) {
            const num = Number(val);
            if (
              !Number.isInteger(num) ||
              (q.min !== undefined && num < q.min) ||
              (q.max !== undefined && num > q.max)
            ) {
              nextErrors[errKey] =
                q.constraintMessage || 'يرجى إدخال عدد صحيح صالح.';
            }
          }
        }
      });
    } else {
      const flat = getFlatDraftMap();
      for (const q of section.questions) {
        if (!isQuestionVisible(q, flat)) continue;
        const val = flat[q.name];
        if (q.required) {
          if (Array.isArray(val) ? val.length === 0 : !String(val || '').trim()) {
            nextErrors[q.name] = 'هذا الحقل إلزامي.';
            continue;
          }
        }
        if (q.name === 'email' && String(val || '').trim()) {
          if (!EMAIL_REGEX.test(String(val).trim())) {
            nextErrors[q.name] =
              q.constraintMessage || 'يرجى إدخال بريد إلكتروني صحيح.';
          }
        }
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (!currentSection) return;
    if (!validateSection(currentSection)) return;
    if (stepIndex < template.sections.length - 1) {
      setStepIndex((s) => s + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setSubmittedSummary(true);
    }
  };

  const totalBeneficiaries = useMemo(
    () =>
      draft.training_programs.reduce((sum, p) => {
        const n = parseInt(p.beneficiary_count, 10);
        return sum + (Number.isFinite(n) && n > 0 ? n : 0);
      }, 0),
    [draft.training_programs]
  );

  const renderInteractiveField = (
    q: SurveyQuestion,
    value: string | string[],
    onChange: (val: string | string[]) => void,
    errorText?: string,
    keyPrefix = ''
  ) => {
    const fieldId = `${keyPrefix}${q.name}`;

    return (
      <div key={fieldId} className="space-y-2">
        <label
          htmlFor={fieldId}
          className="block text-sm font-semibold text-slate-900"
        >
          {q.label}
          {q.required && <span className="mr-1 text-[#DC2626]">*</span>}
        </label>
        {q.hint && <p className="text-xs text-slate-500">{q.hint}</p>}

        {q.type === 'text' && (
          <input
            id={fieldId}
            type={q.name === 'email' ? 'email' : 'text'}
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => onChange(e.target.value)}
            className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0D1B4C] focus:outline-none"
          />
        )}

        {q.type === 'integer' && (
          <input
            id={fieldId}
            type="number"
            min={q.min ?? 1}
            max={q.max ?? 10000}
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => onChange(e.target.value)}
            className="w-full max-w-xs rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono-num text-slate-900 focus:border-[#0D1B4C] focus:outline-none"
          />
        )}

        {q.type === 'date' && (
          <input
            id={fieldId}
            type="date"
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => onChange(e.target.value)}
            className="w-full max-w-xs rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono-num text-slate-900 focus:border-[#0D1B4C] focus:outline-none"
          />
        )}

        {q.type === 'multiline' && (
          <textarea
            id={fieldId}
            rows={3}
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => onChange(e.target.value)}
            className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-[#0D1B4C] focus:outline-none"
          />
        )}

        {q.type === 'dropdown' && (
          <select
            id={fieldId}
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => onChange(e.target.value)}
            className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0D1B4C] focus:outline-none"
          >
            <option value="">— اختر من القائمة —</option>
            {(q.choices || []).map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        )}

        {q.type === 'select_one' && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-1">
            {(q.choices || []).map((c) => {
              const checked = value === c.value;
              return (
                <label
                  key={c.value}
                  className={`flex items-center gap-3 rounded-md border px-3.5 py-2.5 text-sm transition-colors cursor-pointer ${
                    checked
                      ? 'border-[#0D1B4C] bg-slate-50 font-semibold text-[#0D1B4C]'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name={fieldId}
                    value={c.value}
                    checked={checked}
                    onChange={() => onChange(c.value)}
                    className="h-4 w-4 accent-[#0D1B4C]"
                  />
                  <span>{c.label}</span>
                </label>
              );
            })}
          </div>
        )}

        {q.type === 'select_multiple' && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-1">
            {(q.choices || []).map((c) => {
              const arr = Array.isArray(value) ? value : [];
              const checked = arr.includes(c.value);
              return (
                <label
                  key={c.value}
                  className={`flex items-center gap-3 rounded-md border px-3.5 py-2.5 text-sm transition-colors cursor-pointer ${
                    checked
                      ? 'border-[#15803D] bg-green-50 font-semibold text-[#166534]'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      const next = checked
                        ? arr.filter((v) => v !== c.value)
                        : [...arr, c.value];
                      onChange(next);
                    }}
                    className="h-4 w-4 accent-[#15803D]"
                  />
                  <span>{c.label}</span>
                </label>
              );
            })}
          </div>
        )}

        {errorText && (
          <p role="alert" className="text-xs font-medium text-[#DC2626]">
            ⚠️ {errorText}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Toolbar (hidden when printing) */}
      <div className="no-print flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            onClick={() => setMode('interactive')}
            className={`rounded px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'interactive'
                ? 'bg-white text-[#0D1B4C] border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            📝 معاينة تفاعلية (XLSForm)
          </button>
          <button
            type="button"
            onClick={() => setMode('printable')}
            className={`rounded px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'printable'
                ? 'bg-white text-[#0D1B4C] border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            🖨️ النسخة الورقية الرسمية (PDF)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {activeForm && (
            <a
              href={activeForm.responderUri}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md border border-green-700 bg-white px-4 py-2 text-sm font-semibold text-[#15803D] hover:bg-green-50 whitespace-nowrap"
            >
              🔗 فتح نموذج Google Forms الحي
            </a>
          )}
          <button
            type="button"
            onClick={onExportCsv}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            📥 تنزيل XLSForm
          </button>
          {mode === 'printable' && (
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-md bg-[#0D1B4C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#172B6B] whitespace-nowrap cursor-pointer"
            >
              🖨️ طباعة / حفظ PDF
            </button>
          )}
        </div>
      </div>

      {/* Mode 1: Interactive Step-by-Step XLSForm Simulation */}
      {mode === 'interactive' && (
        <div className="mx-auto max-w-4xl rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
          {/* Institutional Header */}
          <div className="border-b border-slate-200 pb-6 text-center">
            {!logoError ? (
              <img
                src={AZAL_LOGO_PATH}
                alt="شعار مستشفى آزال النموذجي — التدريب والتعليم المستمر"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="mx-auto max-h-24 w-auto object-contain"
              />
            ) : (
              <p className="font-display text-lg font-bold text-[#0D1B4C]">
                {template.hospitalName} — {template.unitName}
              </p>
            )}
            <h1 className="mt-4 font-display text-2xl font-bold text-[#0D1B4C]">
              {template.title}
            </h1>
            <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              {template.description}
            </p>
          </div>

          {/* Step Indicator */}
          {!submittedSummary && (
            <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4 border-b border-slate-200 pb-6">
              {template.sections.map((sec, i) => {
                const isCurrent = i === stepIndex;
                const isDone = i < stepIndex;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setStepIndex(i)}
                    className={`rounded-md border px-3 py-2.5 text-right text-xs transition-colors cursor-pointer ${
                      isCurrent
                        ? 'border-[#0D1B4C] bg-[#0D1B4C] text-white font-semibold'
                        : isDone
                          ? 'border-green-300 bg-green-50 text-[#166534] font-medium'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <span className="block font-mono-num opacity-80">
                      {sec.code}
                    </span>
                    <span className="mt-0.5 block truncate">
                      {sec.title.replace(/^القسم [^:]+:\s*/, '')}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Completed Test Validation Summary */}
          {submittedSummary ? (
            <div className="mt-8 space-y-6">
              <div className="rounded-md border border-green-300 bg-green-50 p-6">
                <h2 className="font-display text-xl font-bold text-[#166534]">
                  ✅ تم التحقق من اكتمال الاستبيان التجريبي بنجاح
                </h2>
                <p className="mt-2 text-sm text-green-900">
                  جميع الحقول الإلزامية والشروط المنطقية (Relevant & Constraints) صالحة ومكتملة. يمكنك الآن مشاركة رابط Google Forms الرسمي مع رؤساء الأقسام ومديري الإدارات.
                </p>
              </div>

              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3 rounded-md border border-slate-200 bg-slate-50 p-5 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">مقدم الطلب</dt>
                  <dd className="mt-1 font-bold text-slate-900">
                    {draft.respondent_name}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">عدد البرامج المقترحة</dt>
                  <dd className="mt-1 font-bold text-[#0D1B4C] tabular-nums">
                    {draft.training_programs.length}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">إجمالي الموظفين المستهدفين</dt>
                  <dd className="mt-1 font-bold text-[#15803D] tabular-nums">
                    {totalBeneficiaries}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedSummary(false);
                    setStepIndex(0);
                  }}
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  تعديل المدخلات التجريبية
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(createInitialDraftAnswers());
                    setErrors({});
                    setSubmittedSummary(false);
                    setStepIndex(0);
                  }}
                  className="rounded-md bg-[#0D1B4C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#172B6B] cursor-pointer"
                >
                  بدء معاينة جديدة
                </button>
              </div>
            </div>
          ) : (
            currentSection && (
              <div className="mt-6 space-y-6">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0D1B4C]">
                    {currentSection.title}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {currentSection.description}
                  </p>
                </div>

                {currentSection.isRepeatable ? (
                  <div className="space-y-8">
                    {currentSection.repeatNote && (
                      <div className="rounded-md border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
                        📌 {currentSection.repeatNote}
                      </div>
                    )}

                    {draft.training_programs.map((program, pIdx) => {
                      const progMap = program as unknown as Record<
                        string,
                        string | string[]
                      >;
                      return (
                        <div
                          key={program.id}
                          className="rounded-md border border-slate-200 bg-slate-50/50 p-6 space-y-6"
                        >
                          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                            <h3 className="font-display text-base font-bold text-[#0D1B4C]">
                              سجل البرنامج التدريبي المقترح ({pIdx + 1})
                            </h3>
                            {draft.training_programs.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    training_programs: prev.training_programs.filter(
                                      (_, i) => i !== pIdx
                                    ),
                                  }))
                                }
                                className="rounded border border-red-200 bg-white px-3 py-1 text-xs font-semibold text-[#DC2626] hover:bg-red-50 cursor-pointer"
                              >
                                🗑️ إزالة السجل
                              </button>
                            )}
                          </div>

                          <div className="space-y-5">
                            {currentSection.questions.map((q) => {
                              if (!isQuestionVisible(q, progMap)) return null;
                              const fieldKey = q.name as keyof TrainingProgramDraft;
                              return renderInteractiveField(
                                q,
                                (program[fieldKey] as string | string[]) ?? '',
                                (val) => setProgramField(pIdx, fieldKey, val),
                                errors[`prog_${pIdx}_${q.name}`],
                                `prog_${pIdx}_`
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          training_programs: [
                            ...prev.training_programs,
                            createEmptyProgramDraft(),
                          ],
                        }))
                      }
                      className="w-full rounded-md border border-dashed border-[#15803D] bg-white py-3 text-sm font-semibold text-[#15803D] transition-colors hover:bg-green-50 cursor-pointer"
                    >
                      ➕ إضافة سجل لبرنامج تدريبي آخر
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {currentSection.questions.map((q) => {
                      const flat = getFlatDraftMap();
                      if (!isQuestionVisible(q, flat)) return null;
                      return renderInteractiveField(
                        q,
                        flat[q.name] ?? '',
                        (val) => setRootField(q.name, val),
                        errors[q.name]
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-slate-200 pt-6">
                  <button
                    type="button"
                    disabled={stepIndex === 0}
                    onClick={() => setStepIndex((s) => Math.max(0, s - 1))}
                    className="rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    → القسم السابق
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="rounded-md bg-[#0D1B4C] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#172B6B] cursor-pointer"
                  >
                    {stepIndex === template.sections.length - 1
                      ? '✓ التحقق من الاستبيان'
                      : 'القسم التالي ←'}
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      )}

      {/* Mode 2: Official Printable Paper Document */}
      {mode === 'printable' && (
        <article className="print-container mx-auto max-w-4xl rounded-lg border border-slate-300 bg-white p-8 sm:p-10 text-slate-900">
          {/* Official Hospital Letterhead */}
          <header className="border-b-2 border-[#0D1B4C] pb-5">
            {!logoError ? (
              <img
                src={AZAL_LOGO_PATH}
                alt="الجمهورية اليمنية — مستشفى آزال النموذجي — التدريب والتعليم المستمر"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="mx-auto max-h-28 w-auto object-contain"
              />
            ) : (
              <div className="text-center">
                <h1 className="font-display text-xl font-bold text-[#0D1B4C]">
                  {template.hospitalName} — {template.unitName}
                </h1>
              </div>
            )}
            <div className="mt-4 text-center">
              <h2 className="font-display text-2xl font-bold text-[#0D1B4C]">
                {template.title}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {template.description}
              </p>
            </div>
          </header>

          {/* All 4 Sections Formatted Cleanly for Official Hospital Print */}
          <div className="mt-6 space-y-8">
            {template.sections.map((section) => (
              <section key={section.id} className="space-y-4">
                <div className="border-b border-slate-300 bg-slate-50 px-4 py-2.5">
                  <h3 className="font-display text-base font-bold text-[#0D1B4C]">
                    {section.title}
                  </h3>
                  {section.repeatNote && (
                    <p className="mt-1 text-xs text-slate-600">
                      {section.repeatNote}
                    </p>
                  )}
                </div>

                <div className="space-y-4 px-1">
                  {section.questions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="print-break-inside-avoid border-b border-slate-100 pb-3.5 last:border-b-0"
                    >
                      <p className="text-sm font-semibold text-slate-900">
                        <span className="font-mono-num ml-1.5 text-xs text-slate-500">
                          {idx + 1}.
                        </span>
                        {q.label}
                        {q.required && <span className="mr-1 text-[#DC2626]">*</span>}
                      </p>
                      {q.hint && (
                        <p className="mt-0.5 text-xs text-slate-500">{q.hint}</p>
                      )}

                      {q.choices && q.choices.length > 0 ? (
                        <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-slate-800">
                          {q.choices.map((c) => (
                            <div key={c.value} className="flex items-center gap-2">
                              <span className="inline-block h-3.5 w-3.5 rounded-xs border border-slate-400 shrink-0" />
                              <span>{c.label}</span>
                            </div>
                          ))}
                        </div>
                      ) : q.type === 'multiline' ? (
                        <div className="mt-2 h-16 rounded border border-slate-300 bg-white" />
                      ) : (
                        <div className="mt-2 h-8 rounded border-b border-slate-400" />
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}

            {/* Formal Sign-Off Box */}
            <section className="print-break-inside-avoid mt-8 grid grid-cols-3 gap-6 border-t-2 border-[#0D1B4C] pt-6 text-center text-xs">
              <div>
                <p className="font-bold text-[#0D1B4C]">توقيع مقدم الطلب</p>
                <div className="mt-10 border-b border-slate-400" />
              </div>
              <div>
                <p className="font-bold text-[#0D1B4C]">اعتماد رئيس القسم / مدير الإدارة</p>
                <div className="mt-10 border-b border-slate-400" />
              </div>
              <div>
                <p className="font-bold text-[#0D1B4C]">استلام إدارة التدريب والتعليم المستمر (CME)</p>
                <div className="mt-10 border-b border-slate-400" />
              </div>
            </section>
          </div>
        </article>
      )}
    </div>
  );
};
