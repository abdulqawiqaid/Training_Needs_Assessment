import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  GoogleFormResource,
  GoogleFormResponseItem,
  LinkedGoogleForm,
  SurveyTemplate,
} from './types/survey';
import {
  AZAL_LOGO_PATH,
  generateXlsFormCsv,
  INITIAL_AZAL_SURVEY_TEMPLATE,
} from './data/azalSurveyTemplate';
import {
  clearCachedToken,
  googleSignIn,
  initAuth,
  logout,
} from './services/auth';
import {
  AuthExpiredError,
  buildBatchUpdateRequestsFromTemplate,
  createAzalGoogleForm,
  extractFormIdFromInput,
  fetchGoogleForm,
  fetchGoogleFormResponses,
  updateExistingAzalGoogleForm,
} from './services/googleFormsApi';
import { SignedOutLanding } from './components/SignedOutLanding';
import { FormBuilderStudio } from './components/FormBuilderStudio';
import { SurveyPreviewView } from './components/SurveyPreviewView';
import { LiveResponsesView } from './components/LiveResponsesView';
import { LinkedFormsView } from './components/LinkedFormsView';
import { ConfirmModal } from './components/ConfirmModal';

type WorkspaceTab = 'builder' | 'preview' | 'responses' | 'forms';

const STORAGE_TEMPLATE_KEY = 'azal_tna_2027_template_v1';
const STORAGE_FORMS_KEY = 'azal_tna_2027_linked_forms_v1';
const STORAGE_ACTIVE_FORM_KEY = 'azal_tna_2027_active_form_id_v1';

interface PendingConfirmAction {
  type: 'publish_new' | 'update_active' | 'reset_template' | 'unlink_form';
  targetForm?: LinkedGoogleForm;
}

export default function App() {
  // Authentication state (gated by default per Google Workspace guidelines)
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(true);
  const [needsAuth, setNeedsAuth] = useState<boolean>(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Navigation & responsive sidebar
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('builder');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Local non-sensitive survey template & linked form IDs
  const [template, setTemplate] = useState<SurveyTemplate>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_TEMPLATE_KEY);
      if (saved) return JSON.parse(saved) as SurveyTemplate;
    } catch {
      // Fallback to official template
    }
    return INITIAL_AZAL_SURVEY_TEMPLATE;
  });

  const [linkedForms, setLinkedForms] = useState<LinkedGoogleForm[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_FORMS_KEY);
      if (saved) return JSON.parse(saved) as LinkedGoogleForm[];
    } catch {
      // Fallback to empty list
    }
    return [];
  });

  const [activeFormId, setActiveFormId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_ACTIVE_FORM_KEY);
    } catch {
      return null;
    }
  });

  // Live Google Forms API data state
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishSuccessBanner, setPublishSuccessBanner] = useState<{
    form: LinkedGoogleForm;
    totalQuestions: number;
    totalSections: number;
    action: 'created' | 'updated';
  } | null>(null);

  const [liveFormResource, setLiveFormResource] =
    useState<GoogleFormResource | null>(null);
  const [liveResponses, setLiveResponses] = useState<GoogleFormResponseItem[]>(
    []
  );
  const [isLoadingResponses, setIsLoadingResponses] = useState<boolean>(false);
  const [responsesError, setResponsesError] = useState<string | null>(null);

  const [isLinkingForm, setIsLinkingForm] = useState<boolean>(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  const [pendingConfirm, setPendingConfirm] =
    useState<PendingConfirmAction | null>(null);
  const [sidebarLogoError, setSidebarLogoError] = useState<boolean>(false);

  // Persist non-sensitive template & form metadata locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_TEMPLATE_KEY, JSON.stringify(template));
    } catch {
      // Ignore storage quota errors
    }
  }, [template]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FORMS_KEY, JSON.stringify(linkedForms));
    } catch {
      // Ignore storage quota errors
    }
  }, [linkedForms]);

  useEffect(() => {
    try {
      if (activeFormId) {
        localStorage.setItem(STORAGE_ACTIVE_FORM_KEY, activeFormId);
      } else {
        localStorage.removeItem(STORAGE_ACTIVE_FORM_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [activeFormId]);

  // Auth listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const activeForm = useMemo(
    () => linkedForms.find((f) => f.formId === activeFormId) || null,
    [linkedForms, activeFormId]
  );

  const handleAuthExpired = useCallback(() => {
    clearCachedToken();
    setToken(null);
    setNeedsAuth(true);
    setAuthNotice(
      'انتهت صلاحية جلسة الاتصال بـ Google Forms. يرجى تسجيل الدخول مجدداً للمتابعة.'
    );
  }, []);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setToken(result.accessToken);
        setNeedsAuth(false);
      }
    } catch (err: unknown) {
      console.error('Google sign-in failed:', err);
      setAuthNotice(
        'تم إلغاء تسجيل الدخول أو حظر النافذة المنبثقة. يرجى السماح بالنوافذ المنبثقة والمحاولة مرة أخرى.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setToken(null);
    setNeedsAuth(true);
    setLiveFormResource(null);
    setLiveResponses([]);
  };

  const loadLiveFormAndResponses = useCallback(
    async (formId: string, accessToken: string) => {
      setIsLoadingResponses(true);
      setResponsesError(null);
      try {
        const [formDoc, responseList] = await Promise.all([
          fetchGoogleForm(accessToken, formId),
          fetchGoogleFormResponses(accessToken, formId),
        ]);
        setLiveFormResource(formDoc);
        setLiveResponses(responseList);
      } catch (err: unknown) {
        if (err instanceof AuthExpiredError) {
          handleAuthExpired();
          return;
        }
        setResponsesError(
          err instanceof Error
            ? err.message
            : 'تعذر جلب الاستجابات من Google Forms.'
        );
      } finally {
        setIsLoadingResponses(false);
      }
    },
    [handleAuthExpired]
  );

  // Auto-fetch live responses when entering Responses tab with an active form
  useEffect(() => {
    if (activeTab === 'responses' && activeFormId && token && !needsAuth) {
      loadLiveFormAndResponses(activeFormId, token);
    }
  }, [activeTab, activeFormId, token, needsAuth, loadLiveFormAndResponses]);

  const handleExportXlsFormCsv = () => {
    const csv = generateXlsFormCsv(template);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Azal_Training_Needs_Assessment_2027_XLSForm.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const executeConfirmedAction = async () => {
    if (!pendingConfirm) return;
    const action = pendingConfirm;

    if (action.type === 'reset_template') {
      setTemplate(INITIAL_AZAL_SURVEY_TEMPLATE);
      setPendingConfirm(null);
      return;
    }

    if (action.type === 'unlink_form' && action.targetForm) {
      const targetId = action.targetForm.formId;
      setLinkedForms((prev) => prev.filter((f) => f.formId !== targetId));
      if (activeFormId === targetId) {
        setActiveFormId(null);
        setLiveFormResource(null);
        setLiveResponses([]);
      }
      setPendingConfirm(null);
      return;
    }

    if (!token) {
      setPendingConfirm(null);
      handleAuthExpired();
      return;
    }

    if (action.type === 'publish_new') {
      setIsPublishing(true);
      setPublishError(null);
      try {
        const { form, totalQuestions, totalSections } =
          await createAzalGoogleForm(token, template);

        const newLinked: LinkedGoogleForm = {
          formId: form.formId,
          title: form.info?.title || template.title,
          responderUri:
            form.responderUri ||
            `https://docs.google.com/forms/d/${form.formId}/viewform`,
          editUri: `https://docs.google.com/forms/d/${form.formId}/edit`,
          linkedAt: new Date().toISOString(),
          questionCount: totalQuestions,
        };

        setLinkedForms((prev) => [
          newLinked,
          ...prev.filter((f) => f.formId !== newLinked.formId),
        ]);
        setActiveFormId(newLinked.formId);
        setLiveFormResource(form);
        setLiveResponses([]);
        setPublishSuccessBanner({
          form: newLinked,
          totalQuestions,
          totalSections,
          action: 'created',
        });
      } catch (err: unknown) {
        if (err instanceof AuthExpiredError) {
          handleAuthExpired();
        } else {
          setPublishError(
            err instanceof Error
              ? err.message
              : 'تعذر إنشاء النموذج في Google Forms.'
          );
        }
      } finally {
        setIsPublishing(false);
        setPendingConfirm(null);
      }
      return;
    }

    if (action.type === 'update_active' && activeForm) {
      setIsPublishing(true);
      setPublishError(null);
      try {
        const { form, totalQuestions, totalSections } =
          await updateExistingAzalGoogleForm(token, activeForm.formId, template);

        const updatedLinked: LinkedGoogleForm = {
          ...activeForm,
          title: form.info?.title || template.title,
          responderUri: form.responderUri || activeForm.responderUri,
          questionCount: totalQuestions,
        };

        setLinkedForms((prev) =>
          prev.map((f) =>
            f.formId === updatedLinked.formId ? updatedLinked : f
          )
        );
        setLiveFormResource(form);
        setPublishSuccessBanner({
          form: updatedLinked,
          totalQuestions,
          totalSections,
          action: 'updated',
        });
      } catch (err: unknown) {
        if (err instanceof AuthExpiredError) {
          handleAuthExpired();
        } else {
          setPublishError(
            err instanceof Error
              ? err.message
              : 'تعذر تحديث النموذج في Google Forms.'
          );
        }
      } finally {
        setIsPublishing(false);
        setPendingConfirm(null);
      }
    }
  };

  const handleLinkExistingForm = async (rawInput: string) => {
    setLinkError(null);
    const parsedId = extractFormIdFromInput(rawInput);
    if (!parsedId) {
      setLinkError(
        'صيغة الرابط أو المعرّف غير صالحة. يرجى لصق رابط Google Form كامل أو معرّف النموذج.'
      );
      return;
    }

    if (!token) {
      handleAuthExpired();
      return;
    }

    setIsLinkingForm(true);
    try {
      const formDoc = await fetchGoogleForm(token, parsedId);
      const qCount = (formDoc.items || []).filter(
        (item) => item.questionItem
      ).length;

      const linked: LinkedGoogleForm = {
        formId: formDoc.formId,
        title: formDoc.info?.title || 'استبيان Google Forms مرتبط',
        responderUri:
          formDoc.responderUri ||
          `https://docs.google.com/forms/d/${formDoc.formId}/viewform`,
        editUri: `https://docs.google.com/forms/d/${formDoc.formId}/edit`,
        linkedAt: new Date().toISOString(),
        questionCount: qCount,
      };

      setLinkedForms((prev) => [
        linked,
        ...prev.filter((f) => f.formId !== linked.formId),
      ]);
      setActiveFormId(linked.formId);
      setLiveFormResource(formDoc);
    } catch (err: unknown) {
      if (err instanceof AuthExpiredError) {
        handleAuthExpired();
      } else {
        setLinkError(
          err instanceof Error
            ? err.message
            : 'تعذر قراءة النموذج من Google Forms.'
        );
      }
    } finally {
      setIsLinkingForm(false);
    }
  };

  const publishStats = useMemo(
    () => buildBatchUpdateRequestsFromTemplate(template),
    [template]
  );

  // Loading auth state
  if (isCheckingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6">
        <div className="rounded-lg border border-slate-200 bg-white px-8 py-6 text-center">
          <p className="font-display text-base font-bold text-[#0D1B4C]">
            مستشفى آزال النموذجي — التدريب والتعليم المستمر
          </p>
          <p className="mt-2 text-sm text-slate-500">
            جاري التحقق من حالة الاتصال بـ Google Forms...
          </p>
        </div>
      </div>
    );
  }

  // Signed-out gate (no fake/seeded data)
  if (needsAuth) {
    return (
      <SignedOutLanding
        onSignIn={handleLogin}
        isSigningIn={isLoggingIn}
        notice={authNotice}
      />
    );
  }

  const navItems: Array<{ id: WorkspaceTab; icon: string; label: string }> = [
    { id: 'builder', icon: '🛠️', label: 'استوديو إعداد النموذج' },
    { id: 'preview', icon: '📝', label: 'معاينة وطباعة الاستبيان' },
    { id: 'responses', icon: '📊', label: 'الاستجابات والتحليلات' },
    { id: 'forms', icon: '🔗', label: 'النماذج المرتبطة' },
  ];

  const tabBreadcrumb: Record<WorkspaceTab, string> = {
    builder: 'استوديو إعداد النموذج',
    preview: 'معاينة وطباعة الاستبيان',
    responses: 'الاستجابات الحية والتحليلات',
    forms: 'إدارة النماذج المرتبطة',
  };

  // Confirmation modal config
  const confirmProps = (() => {
    if (!pendingConfirm) return null;
    if (pendingConfirm.type === 'publish_new') {
      return {
        title: 'تأكيد إنشاء ونشر نموذج Google Forms جديد',
        description:
          'سيتم إنشاء نموذج جديد داخل حسابك في Google Forms وتعبئته بجميع الأقسام والأسئلة المعتمدة لاستبيان الاحتياجات التدريبية 2027.',
        details: [
          { label: 'عنوان النموذج', value: template.title },
          { label: 'عدد الأقسام (الصفحات)', value: `${publishStats.totalSections}` },
          { label: 'إجمالي الأسئلة', value: `${publishStats.totalQuestions}` },
          {
            label: 'نماذج البرامج المتكررة',
            value: `${template.programSlotsForGoogleForm}`,
          },
        ],
        confirmLabel: 'تأكيد النشر الآن',
        variant: 'primary' as const,
      };
    }
    if (pendingConfirm.type === 'update_active' && activeForm) {
      return {
        title: 'تأكيد تحديث نموذج Google Forms المرتبط',
        description:
          'سيتم استبدال هيكل الأسئلة الحالي في النموذج المرتبط بالتعديلات الجديدة في الاستوديو. يرجى التأكد قبل المتابعة لأن تعديل الأسئلة في نموذج نشط قد يؤثر على هيكل الاستجابات.',
        details: [
          { label: 'النموذج المستهدف', value: activeForm.title },
          { label: 'معرّف النموذج', value: activeForm.formId },
          { label: 'عدد الأسئلة الجديدة', value: `${publishStats.totalQuestions}` },
        ],
        confirmLabel: 'تأكيد التحديث',
        variant: 'danger' as const,
      };
    }
    if (pendingConfirm.type === 'reset_template') {
      return {
        title: 'استعادة القالب الرسمي 2027',
        description:
          'سيتم تجاهل التعديلات المحلية على الأسئلة واستعادة هيكل XLSForm الرسمي الكامل لمستشفى آزال النموذجي لعام 2027.',
        confirmLabel: 'استعادة القالب الرسمي',
        variant: 'danger' as const,
      };
    }
    if (pendingConfirm.type === 'unlink_form' && pendingConfirm.targetForm) {
      return {
        title: 'فصل النموذج من مساحة العمل',
        description:
          'سيتم إزالة هذا النموذج من قائمة النماذج المرتبطة في هذا التطبيق فقط (لن يتم حذفه من حسابك في Google Forms).',
        details: [
          { label: 'عنوان النموذج', value: pendingConfirm.targetForm.title },
          { label: 'المعرّف', value: pendingConfirm.targetForm.formId },
        ],
        confirmLabel: 'فصل النموذج',
        variant: 'danger' as const,
      };
    }
    return null;
  })();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      {/* Desktop Sidebar (264px fixed) */}
      <aside className="no-print hidden lg:flex lg:w-66 lg:flex-col lg:fixed lg:inset-y-0 lg:right-0 border-l border-slate-200 bg-white">
        <div className="border-b border-slate-200 p-5">
          {!sidebarLogoError ? (
            <img
              src={AZAL_LOGO_PATH}
              alt="شعار مستشفى آزال النموذجي — التدريب والتعليم المستمر"
              referrerPolicy="no-referrer"
              onError={() => setSidebarLogoError(true)}
              className="mx-auto max-h-16 w-auto object-contain"
            />
          ) : (
            <div className="text-center">
              <p className="font-display text-base font-bold text-[#0D1B4C]">
                مستشفى آزال النموذجي
              </p>
              <p className="text-xs text-[#15803D]">التدريب والتعليم المستمر</p>
            </div>
          )}
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="القائمة الرئيسية">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-md px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#0D1B4C] text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span aria-hidden="true">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active Form Quick Context */}
        <div className="border-t border-slate-200 p-4 space-y-3">
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-medium text-slate-500">
              النموذج المرتبط حالياً
            </p>
            {activeForm ? (
              <>
                <p className="mt-1 text-xs font-bold text-[#0D1B4C] truncate">
                  {activeForm.title}
                </p>
                <a
                  href={activeForm.responderUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-block text-xs font-semibold text-[#15803D] hover:underline"
                >
                  فتح رابط التعبئة ←
                </a>
              </>
            ) : (
              <p className="mt-1 text-xs text-slate-600">
                لم يُنشر نموذج بعد
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate">
                {user?.displayName || 'منسق التدريب'}
              </p>
              <p className="text-xs text-slate-500 truncate">
                {user?.email || ''}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              خروج
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-72 flex-col bg-white border-l border-slate-200 p-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <span className="font-display text-base font-bold text-[#0D1B4C]">
                مستشفى آزال النموذجي
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700"
              >
                ✕
              </button>
            </div>
            <nav className="mt-4 flex-1 space-y-1">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-md px-3.5 py-2.5 text-sm font-semibold whitespace-nowrap ${
                      isActive
                        ? 'bg-[#0D1B4C] text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-slate-200 pt-4">
              <p className="text-xs font-semibold text-slate-800 truncate">
                {user?.email}
              </p>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-2 w-full rounded-md border border-slate-300 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                تسجيل الخروج
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pr-66">
        {/* Contextual Top Bar (Single Row, Clean Contract) */}
        <header className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-700"
                aria-label="فتح القائمة"
              >
                ☰
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="hidden sm:inline text-slate-500 whitespace-nowrap">
                  خطة التدريب 2027
                </span>
                <span className="hidden sm:inline text-slate-300">/</span>
                <span className="font-display font-bold text-[#0D1B4C] truncate">
                  {tabBreadcrumb[activeTab]}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {activeTab !== 'builder' && (
                <button
                  type="button"
                  onClick={() => setActiveTab('builder')}
                  className="rounded-md bg-[#0D1B4C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#172B6B] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  استوديو النموذج
                </button>
              )}
              {activeTab === 'builder' && (
                <button
                  type="button"
                  disabled={isPublishing}
                  onClick={() => setPendingConfirm({ type: 'publish_new' })}
                  className="rounded-md bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isPublishing ? 'جاري النشر...' : 'نشر إلى Google Forms'}
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-7 sm:px-8">
          {publishError && (
            <div
              role="alert"
              className="no-print mb-6 flex items-center justify-between gap-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <span>⚠️ {publishError}</span>
              <button
                type="button"
                onClick={() => setPublishError(null)}
                className="text-xs font-semibold text-red-900 underline cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          )}

          {activeTab === 'builder' && (
            <FormBuilderStudio
              template={template}
              onChangeTemplate={setTemplate}
              activeForm={activeForm}
              isPublishing={isPublishing}
              publishSuccessBanner={publishSuccessBanner}
              onRequestPublishNew={() =>
                setPendingConfirm({ type: 'publish_new' })
              }
              onRequestUpdateActive={() =>
                setPendingConfirm({ type: 'update_active' })
              }
              onRequestResetTemplate={() =>
                setPendingConfirm({ type: 'reset_template' })
              }
              onExportCsv={handleExportXlsFormCsv}
              onNavigateResponses={() => setActiveTab('responses')}
              onNavigatePreview={() => setActiveTab('preview')}
            />
          )}

          {activeTab === 'preview' && (
            <SurveyPreviewView
              template={template}
              activeForm={activeForm}
              onExportCsv={handleExportXlsFormCsv}
            />
          )}

          {activeTab === 'responses' && (
            <LiveResponsesView
              activeForm={activeForm}
              liveFormResource={liveFormResource}
              responses={liveResponses}
              isLoading={isLoadingResponses}
              errorMessage={responsesError}
              onRefresh={() => {
                if (activeFormId && token) {
                  loadLiveFormAndResponses(activeFormId, token);
                }
              }}
              onGoToBuilder={() => setActiveTab('builder')}
              onGoToForms={() => setActiveTab('forms')}
            />
          )}

          {activeTab === 'forms' && (
            <LinkedFormsView
              linkedForms={linkedForms}
              activeFormId={activeFormId}
              isLinking={isLinkingForm}
              linkError={linkError}
              onLinkExistingForm={handleLinkExistingForm}
              onSelectActiveForm={(formId) => setActiveFormId(formId)}
              onRequestUnlinkForm={(form) =>
                setPendingConfirm({ type: 'unlink_form', targetForm: form })
              }
              onNavigateResponses={(formId) => {
                setActiveFormId(formId);
                setActiveTab('responses');
              }}
              onNavigateBuilder={() => setActiveTab('builder')}
            />
          )}
        </main>
      </div>

      {/* Mandatory Confirmation Modal for All Mutating Operations */}
      {confirmProps && (
        <ConfirmModal
          isOpen={Boolean(pendingConfirm)}
          title={confirmProps.title}
          description={confirmProps.description}
          details={confirmProps.details}
          confirmLabel={confirmProps.confirmLabel}
          variant={confirmProps.variant}
          isBusy={isPublishing}
          onConfirm={executeConfirmedAction}
          onCancel={() => {
            if (!isPublishing) setPendingConfirm(null);
          }}
        />
      )}
    </div>
  );
}
