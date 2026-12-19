import React, { useMemo, useState } from 'react';
import {
  GoogleFormResource,
  GoogleFormResponseItem,
  LinkedGoogleForm,
} from '../types/survey';

interface LiveResponsesViewProps {
  activeForm: LinkedGoogleForm | null;
  liveFormResource: GoogleFormResource | null;
  responses: GoogleFormResponseItem[];
  isLoading: boolean;
  errorMessage: string | null;
  onRefresh: () => void;
  onGoToBuilder: () => void;
  onGoToForms: () => void;
}

interface QuestionMeta {
  questionId: string;
  title: string;
}

function getAnswerValues(
  response: GoogleFormResponseItem,
  questionId: string
): string[] {
  const ans = response.answers?.[questionId];
  if (!ans?.textAnswers?.answers) return [];
  return ans.textAnswers.answers
    .map((a) => a.value?.trim())
    .filter((v): v is string => Boolean(v));
}

function formatArabicDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-YE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const LiveResponsesView: React.FC<LiveResponsesViewProps> = ({
  activeForm,
  liveFormResource,
  responses,
  isLoading,
  errorMessage,
  onRefresh,
  onGoToBuilder,
  onGoToForms,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [selectedResponse, setSelectedResponse] =
    useState<GoogleFormResponseItem | null>(null);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  const questionsMeta = useMemo<QuestionMeta[]>(() => {
    if (!liveFormResource?.items) return [];
    const list: QuestionMeta[] = [];
    for (const item of liveFormResource.items) {
      const qId = item.questionItem?.question?.questionId;
      if (qId) {
        list.push({
          questionId: qId,
          title: item.title || `سؤال ${qId}`,
        });
      }
    }
    return list;
  }, [liveFormResource]);

  // Identify key Azal 2027 questions dynamically by title
  const keyQuestionIds = useMemo(() => {
    const findFirst = (matcher: (t: string) => boolean) =>
      questionsMeta.find((q) => matcher(q.title))?.questionId;
    const findAll = (matcher: (t: string) => boolean) =>
      questionsMeta.filter((q) => matcher(q.title)).map((q) => q.questionId);

    return {
      respondentName: findFirst((t) => t.includes('اسم مقدم الطلب')),
      jobTitle: findFirst((t) => t.includes('المسمى الوظيفي')),
      department: findFirst((t) => t === 'الإدارة' || t.startsWith('الإدارة')),
      sectionName: findFirst((t) => t.includes('القسم / الوحدة')),
      competencies: findFirst((t) => t.includes('الكفاءات والمهارات')),
      programNames: findAll((t) => t.includes('اسم البرنامج التدريبي')),
      beneficiaryCounts: findAll((t) => t.includes('عدد الموظفين المستهدفين')),
      importances: findAll((t) => t.includes('أهمية البرنامج')),
      urgencies: findAll((t) => t.includes('موعد الحاجة')),
    };
  }, [questionsMeta]);

  const analytics = useMemo(() => {
    const deptCounts = new Map<string, number>();
    const competencyCounts = new Map<string, number>();
    const importanceCounts = new Map<string, number>();
    let totalPrograms = 0;
    let totalBeneficiaries = 0;

    for (const resp of responses) {
      if (keyQuestionIds.department) {
        const vals = getAnswerValues(resp, keyQuestionIds.department);
        vals.forEach((v) => deptCounts.set(v, (deptCounts.get(v) || 0) + 1));
      }
      if (keyQuestionIds.competencies) {
        const vals = getAnswerValues(resp, keyQuestionIds.competencies);
        vals.forEach((v) =>
          competencyCounts.set(v, (competencyCounts.get(v) || 0) + 1)
        );
      }
      for (const pId of keyQuestionIds.programNames) {
        const vals = getAnswerValues(resp, pId);
        if (vals.length > 0 && vals[0]) {
          totalPrograms += 1;
        }
      }
      for (const bId of keyQuestionIds.beneficiaryCounts) {
        const vals = getAnswerValues(resp, bId);
        for (const raw of vals) {
          const parsed = parseInt(raw.replace(/[^\d]/g, ''), 10);
          if (Number.isFinite(parsed) && parsed > 0) {
            totalBeneficiaries += parsed;
          }
        }
      }
      for (const impId of keyQuestionIds.importances) {
        const vals = getAnswerValues(resp, impId);
        vals.forEach((v) =>
          importanceCounts.set(v, (importanceCounts.get(v) || 0) + 1)
        );
      }
    }

    const toSortedArray = (m: Map<string, number>) =>
      Array.from(m.entries())
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count);

    return {
      departments: toSortedArray(deptCounts),
      competencies: toSortedArray(competencyCounts).slice(0, 8),
      importances: toSortedArray(importanceCounts),
      totalPrograms,
      totalBeneficiaries,
    };
  }, [responses, keyQuestionIds]);

  const filteredResponses = useMemo(() => {
    return responses.filter((resp) => {
      if (selectedDepartment !== 'all' && keyQuestionIds.department) {
        const depts = getAnswerValues(resp, keyQuestionIds.department);
        if (!depts.includes(selectedDepartment)) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const allText = Object.values(resp.answers || {})
          .flatMap((a) => a.textAnswers?.answers?.map((x) => x.value) || [])
          .join(' ')
          .toLowerCase();
        const email = (resp.respondentEmail || '').toLowerCase();
        if (!allText.includes(q) && !email.includes(q)) return false;
      }

      return true;
    });
  }, [responses, selectedDepartment, searchQuery, keyQuestionIds.department]);

  const handleCopyResponderLink = async () => {
    if (!activeForm?.responderUri) return;
    try {
      await navigator.clipboard.writeText(activeForm.responderUri);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleExportResponsesCsv = () => {
    if (!responses.length) return;
    const headers = [
      'معرف الاستجابة',
      'وقت الإرسال',
      'البريد الإلكتروني',
      ...questionsMeta.map((q) => q.title),
    ];

    const escapeCsv = (val: string) =>
      /[",\r\n]/.test(val) ? `"${val.replace(/"/g, '""')}"` : val;

    const rows = responses.map((resp) => [
      resp.responseId,
      resp.lastSubmittedTime || resp.createTime,
      resp.respondentEmail || '',
      ...questionsMeta.map((q) =>
        getAnswerValues(resp, q.questionId).join(' | ')
      ),
    ]);

    const csv =
      '\uFEFF' +
      [headers, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Azal_TNA_2027_Responses_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // State 1: No form linked yet
  if (!activeForm) {
    return (
      <section className="rounded-lg border border-slate-200 bg-white p-10 text-center">
        <div className="mx-auto max-w-lg">
          <p className="text-4xl" aria-hidden="true">
            📊
          </p>
          <h1 className="mt-4 font-display text-xl font-bold text-[#0D1B4C]">
            لا يوجد نموذج Google Forms مرتبط حالياً
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            انشر استبيان الاحتياجات التدريبية لعام 2027 مباشرة إلى حسابك في Google Forms، أو اربط نموذجاً قائماً لبدء استعراض وتحليل الاستجابات الحية هنا.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGoToBuilder}
              className="rounded-md bg-[#0D1B4C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#172B6B] whitespace-nowrap cursor-pointer"
            >
              🚀 نشر الاستبيان إلى Google Forms
            </button>
            <button
              type="button"
              onClick={onGoToForms}
              className="rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              🔗 ربط نموذج قائم
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">
              الاستجابات المباشرة من Google Forms ·{' '}
              <span className="font-mono-num">{activeForm.formId}</span>
            </p>
            <h1 className="mt-1 font-display text-xl font-bold text-[#0D1B4C] truncate">
              {liveFormResource?.info?.title || activeForm.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleCopyResponderLink}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              {copiedLink ? '✓ تم نسخ الرابط' : '📋 نسخ رابط الاستبيان'}
            </button>
            <button
              type="button"
              disabled={isLoading || responses.length === 0}
              onClick={handleExportResponsesCsv}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              📥 تصدير CSV
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={onRefresh}
              className="rounded-md bg-[#0D1B4C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#172B6B] disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              {isLoading ? 'جاري التحديث...' : '🔄 تحديث الاستجابات'}
            </button>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <span>⚠️ {errorMessage}</span>
            <button
              type="button"
              onClick={onRefresh}
              className="rounded border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
            >
              إعادة المحاولة
            </button>
          </div>
        )}
      </section>

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="space-y-6" aria-busy="true">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-24 rounded-lg border border-slate-200 bg-white p-5 animate-pulse"
              >
                <div className="h-3 w-24 rounded bg-slate-200" />
                <div className="mt-4 h-7 w-16 rounded bg-slate-200" />
              </div>
            ))}
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-3 animate-pulse">
            {[1, 2, 3, 4].map((r) => (
              <div key={r} className="h-10 w-full rounded bg-slate-100" />
            ))}
          </div>
        </div>
      )}

      {/* Real Empty State: 0 Responses */}
      {!isLoading && !errorMessage && responses.length === 0 && (
        <section className="rounded-lg border border-slate-200 bg-white p-10 text-center">
          <div className="mx-auto max-w-lg">
            <p className="text-4xl" aria-hidden="true">
              📭
            </p>
            <h2 className="mt-4 font-display text-lg font-bold text-[#0D1B4C]">
              لا توجد استجابات مسجلة حتى الآن
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              النموذج جاهز ونشط على Google Forms، ولكن لم يقم أي قسم أو موظف بتعبئته بعد. شارك رابط الاستبيان مع رؤساء الأقسام ومديري الإدارات ثم اضغط على «تحديث الاستجابات».
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleCopyResponderLink}
                className="rounded-md bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] whitespace-nowrap cursor-pointer"
              >
                {copiedLink ? '✓ تم نسخ الرابط' : '📋 نسخ رابط المشاركة للموظفين'}
              </button>
              <a
                href={activeForm.responderUri}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                🔗 فتح الاستبيان وتجربة التعبئة
              </a>
            </div>
          </div>
        </section>
      )}

      {/* Populated Live Responses & Analytics */}
      {!isLoading && responses.length > 0 && (
        <>
          {/* 4-Column Summary KPI Strip */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">إجمالي الاستجابات</p>
              <p className="mt-2 font-mono-num text-3xl font-bold text-[#0D1B4C]">
                {responses.length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">الإدارات المشاركة</p>
              <p className="mt-2 font-mono-num text-3xl font-bold text-[#15803D]">
                {analytics.departments.length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">البرامج المقترحة</p>
              <p className="mt-2 font-mono-num text-3xl font-bold text-[#0D1B4C]">
                {analytics.totalPrograms}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">إجمالي المستهدفين بالتدريب</p>
              <p className="mt-2 font-mono-num text-3xl font-bold text-[#15803D]">
                {analytics.totalBeneficiaries}
              </p>
            </div>
          </section>

          {/* Breakdown Distributions (Clean Solid Bars — No Gradients) */}
          {(analytics.departments.length > 0 ||
            analytics.competencies.length > 0) && (
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-white p-6">
                <h2 className="font-display text-base font-bold text-[#0D1B4C]">
                  توزيع الاستجابات حسب الإدارة
                </h2>
                {analytics.departments.length === 0 ? (
                  <p className="mt-4 text-xs text-slate-500">
                    لا توجد بيانات إدارة مطابقة في النموذج الحالي.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {analytics.departments.map((item) => {
                      const pct = Math.round((item.count / responses.length) * 100);
                      return (
                        <div key={item.label} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-slate-800 truncate">
                              {item.label}
                            </span>
                            <span className="font-mono-num text-slate-500 shrink-0">
                              {item.count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-xs bg-slate-100">
                            <div
                              className="h-2 rounded-xs bg-[#0D1B4C]"
                              style={{ width: `${Math.max(4, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-6">
                <h2 className="font-display text-base font-bold text-[#0D1B4C]">
                  أبرز الكفاءات والمهارات المطلوبة
                </h2>
                {analytics.competencies.length === 0 ? (
                  <p className="mt-4 text-xs text-slate-500">
                    لا توجد بيانات كفاءات مطابقة في النموذج الحالي.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {analytics.competencies.map((item) => {
                      const maxCount = analytics.competencies[0]?.count || 1;
                      const pct = Math.round((item.count / maxCount) * 100);
                      return (
                        <div key={item.label} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-slate-800 truncate">
                              {item.label}
                            </span>
                            <span className="font-mono-num text-slate-500 shrink-0">
                              {item.count}
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-xs bg-slate-100">
                            <div
                              className="h-2 rounded-xs bg-[#15803D]"
                              style={{ width: `${Math.max(6, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Filterable Responses Table */}
          <section className="rounded-lg border border-slate-200 bg-white">
            <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-display text-base font-bold text-[#0D1B4C]">
                سجل الاستجابات ({filteredResponses.length})
              </h2>

              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث بالاسم أو البرنامج أو القسم..."
                  className="w-full sm:w-64 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-[#0D1B4C] focus:outline-none"
                />
                {analytics.departments.length > 0 && (
                  <select
                    value={selectedDepartment}
                    onChange={(e) => setSelectedDepartment(e.target.value)}
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-[#0D1B4C] focus:outline-none"
                  >
                    <option value="all">جميع الإدارات</option>
                    {analytics.departments.map((d) => (
                      <option key={d.label} value={d.label}>
                        {d.label} ({d.count})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-5 py-3">مقدم الطلب</th>
                    <th className="px-5 py-3">الإدارة / القسم</th>
                    <th className="px-5 py-3">البرنامج الرئيسي المقترح</th>
                    <th className="px-5 py-3">تاريخ الإرسال</th>
                    <th className="px-5 py-3 text-left">التفاصيل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredResponses.map((resp) => {
                    const name = keyQuestionIds.respondentName
                      ? getAnswerValues(resp, keyQuestionIds.respondentName)[0]
                      : undefined;
                    const dept = keyQuestionIds.department
                      ? getAnswerValues(resp, keyQuestionIds.department)[0]
                      : undefined;
                    const sec = keyQuestionIds.sectionName
                      ? getAnswerValues(resp, keyQuestionIds.sectionName)[0]
                      : undefined;
                    const firstProgram = keyQuestionIds.programNames[0]
                      ? getAnswerValues(resp, keyQuestionIds.programNames[0])[0]
                      : undefined;

                    return (
                      <tr
                        key={resp.responseId}
                        className="transition-colors hover:bg-slate-50"
                      >
                        <td className="px-5 py-3.5 font-semibold text-slate-900">
                          {name || resp.respondentEmail || 'مشارك'}
                        </td>
                        <td className="px-5 py-3.5 text-slate-600">
                          {dept || '—'}
                          {sec ? ` / ${sec}` : ''}
                        </td>
                        <td className="px-5 py-3.5 text-slate-800 max-w-xs truncate">
                          {firstProgram || '—'}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {formatArabicDateTime(
                            resp.lastSubmittedTime || resp.createTime
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-left">
                          <button
                            type="button"
                            onClick={() => setSelectedResponse(resp)}
                            className="rounded-md border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-[#0D1B4C] hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                          >
                            عرض الإجابات
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* Full Response Detail Modal */}
      {selectedResponse && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-lg border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0D1B4C]">
                  تفاصيل الاستجابة الكاملة
                </h3>
                <p className="text-xs text-slate-500 tabular-nums">
                  {formatArabicDateTime(
                    selectedResponse.lastSubmittedTime ||
                      selectedResponse.createTime
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedResponse(null)}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                إغلاق ✕
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-4 divide-y divide-slate-200">
              {questionsMeta.map((q) => {
                const vals = getAnswerValues(selectedResponse, q.questionId);
                if (vals.length === 0) return null;
                return (
                  <div key={q.questionId} className="py-3">
                    <p className="text-xs font-semibold text-slate-500">
                      {q.title}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-900">
                      {vals.join(' ، ')}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
