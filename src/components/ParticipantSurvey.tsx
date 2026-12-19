import React, { useMemo, useState } from 'react';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import {
  doc,
  initializeFirestore,
  persistentLocalCache,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { INITIAL_AZAL_SURVEY_TEMPLATE } from '../data/azalSurveyTemplate';
import { SurveyQuestion } from '../types/survey';

const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = initializeFirestore(firebaseApp, {
  localCache: persistentLocalCache({}),
});

type AnswerValue = string | string[];
type Answers = Record<string, AnswerValue>;

function isVisible(question: SurveyQuestion, answers: Answers): boolean {
  if (!question.relevant) return true;
  const value = answers[question.relevant.field];
  return question.relevant.operator === 'equals'
    ? value === question.relevant.value
    : Array.isArray(value) && value.includes(question.relevant.value);
}

function Field({
  question,
  value,
  onChange,
}: {
  question: SurveyQuestion;
  value: AnswerValue;
  onChange: (next: AnswerValue) => void;
}) {
  const base = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm text-slate-900 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-100';
  if (question.type === 'multiline') {
    return <textarea rows={3} className={base} value={String(value || '')} onChange={e => onChange(e.target.value)} />;
  }
  if (question.type === 'select_multiple') {
    const selected = Array.isArray(value) ? value : [];
    return <div className="grid gap-2 sm:grid-cols-2">{(question.choices || []).map(choice =>
      <label key={choice.value} className="flex items-start gap-2 rounded-lg border border-slate-200 p-3 text-sm">
        <input type="checkbox" className="mt-1" checked={selected.includes(choice.value)}
          onChange={e => onChange(e.target.checked ? [...selected, choice.value] : selected.filter(v => v !== choice.value))} />
        <span>{choice.label}</span>
      </label>)}</div>;
  }
  if (question.type === 'select_one' || question.type === 'dropdown') {
    return <select className={base} value={String(value || '')} onChange={e => onChange(e.target.value)}>
      <option value="">اختر الإجابة</option>
      {(question.choices || []).map(choice => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
    </select>;
  }
  const type = question.type === 'integer' ? 'number' : question.type === 'date' ? 'date' : question.name === 'email' ? 'email' : 'text';
  return <input className={base} type={type} min={question.min} max={question.max}
    value={String(value || '')} onChange={e => onChange(e.target.value)} />;
}

export default function ParticipantSurvey() {
  const [answers, setAnswers] = useState<Answers>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{kind:'error'|'success'|'pending'; text:string}|null>(null);
  const [submissionId, setSubmissionId] = useState<string | null>(null);

  const questions = useMemo(() => INITIAL_AZAL_SURVEY_TEMPLATE.sections.flatMap(section => section.isRepeatable
    ? [1, 2].flatMap(slot => section.questions.map(q => ({
        ...q,
        name: `${q.name}__${slot}`,
        label: `${q.label} — البرنامج ${slot}`,
        required: slot === 1 ? q.required : false,
        relevant: q.relevant ? { ...q.relevant, field: `${q.relevant.field}__${slot}` } : undefined,
      })))
    : section.questions), []);
  const updateAnswer = (name: string, value: AnswerValue) => setAnswers(prev => ({...prev, [name]: value}));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const missing = questions.find(q => q.required && isVisible(q, answers) &&
      (Array.isArray(answers[q.name]) ? (answers[q.name] as string[]).length === 0 : !String(answers[q.name] || '').trim()));
    if (missing) {
      setNotice({kind:'error', text:`يرجى استكمال الحقل الإلزامي: ${missing.label}`});
      document.getElementById(`question-${missing.name}`)?.scrollIntoView({behavior:'smooth', block:'center'});
      return;
    }
    const invalidNumber = questions.find(q => q.type === 'integer' && String(answers[q.name] || '').trim() && (!Number.isInteger(Number(answers[q.name])) || (q.min !== undefined && Number(answers[q.name]) < q.min) || (q.max !== undefined && Number(answers[q.name]) > q.max)));
    if (invalidNumber) {
      setNotice({kind:'error', text:invalidNumber.constraintMessage || `قيمة غير صحيحة في الحقل: ${invalidNumber.label}`});
      return;
    }
    const email = String(answers.email || '').trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setNotice({kind:'error', text:'يرجى إدخال بريد إلكتروني صحيح.'});
      return;
    }
    setBusy(true);
    setNotice(null);
    const id = submissionId || crypto.randomUUID();
    setSubmissionId(id);
    try {
      const credential = auth.currentUser ? null : await signInAnonymously(auth);
      const currentUser = credential?.user || auth.currentUser;
      if (!currentUser) throw new Error('تعذر إنشاء جلسة إرسال آمنة.');
      const record = {
        submissionId: id,
        surveyId: 'azal-tna-2027',
        schemaVersion: 1,
        answers,
        clientCreatedAt: new Date().toISOString(),
        createdAt: serverTimestamp(),
      };
      const write = setDoc(doc(db, 'trainingNeedSubmissions', id), record);
      if (!navigator.onLine) {
        setNotice({kind:'pending', text:'تمت إضافة الاستجابة إلى مخزن Firestore المحلي بعد التحقق من جلسة الدخول. ستتم المزامنة عند عودة الاتصال.'});
      } else {
        setNotice({kind:'pending', text:'جارٍ حفظ الاستجابة ومزامنتها...'});
      }
      void write.then(() => {
        setNotice({kind:'success', text:'تم استلام الاستجابة ومزامنتها بنجاح.'});
        setBusy(false);
      }).catch(() => {
        setNotice({kind:'error', text:'تعذرت المزامنة. يمكنك إعادة المحاولة؛ سيُستخدم رقم الإرسال نفسه لتجنب التكرار.'});
        setBusy(false);
      });
    } catch (error) {
      setNotice({kind:'error', text:error instanceof Error ? error.message : 'تعذر إنشاء جلسة إرسال. يلزم الاتصال بالإنترنت لأول تسجيل دخول على هذا الجهاز.'});
      setBusy(false);
    }
  };

  if (notice?.kind === 'success') {
    return <main dir="rtl" className="min-h-screen bg-slate-50 px-4 py-12">
      <section className="mx-auto max-w-xl rounded-2xl bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-green-100 text-2xl text-green-700">✓</div>
        <h1 className="mb-3 text-2xl font-bold text-slate-900">تم استلام الاستبيان</h1>
        <p className="text-slate-600">{notice.text}</p>
        <p className="mt-4 break-all text-xs text-slate-400">رقم الإرسال: {submissionId}</p>
      </section>
    </main>;
  }

  return <main dir="rtl" className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
    <div className="mx-auto max-w-3xl">
      <header className="mb-6 rounded-2xl bg-[#0D1B4C] p-6 text-white shadow-sm">
        <p className="mb-2 text-sm text-blue-100">{INITIAL_AZAL_SURVEY_TEMPLATE.hospitalName}</p>
        <h1 className="text-2xl font-bold leading-relaxed">{INITIAL_AZAL_SURVEY_TEMPLATE.title}</h1>
        <p className="mt-3 text-sm leading-7 text-blue-50">{INITIAL_AZAL_SURVEY_TEMPLATE.description}</p>
        <p className="mt-3 text-xs text-blue-100">الحقول المعلّمة بعلامة * إلزامية. يلزم اتصال بالإنترنت لأول تسجيل دخول على هذا الجهاز. بعد ذلك يمكن حفظ الاستجابات دون اتصال ومزامنتها تلقائياً.</p>
      </header>
      <form onSubmit={submit} className="space-y-5">
        {INITIAL_AZAL_SURVEY_TEMPLATE.sections.map(section => <section key={section.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-2 text-lg font-bold text-[#0D1B4C]">{section.title}</h2>
          <p className="mb-5 text-sm leading-6 text-slate-500">{section.description}</p>
          <div className="space-y-5">
            {(section.isRepeatable ? [1, 2].flatMap(slot => section.questions.map(q => ({
              ...q,
              name: `${q.name}__${slot}`,
              label: `${q.label} — البرنامج ${slot}`,
              required: slot === 1 ? q.required : false,
              relevant: q.relevant ? { ...q.relevant, field: `${q.relevant.field}__${slot}` } : undefined,
            }))) : section.questions).filter(q => isVisible(q, answers)).map(question => <div key={question.name} id={`question-${question.name}`} className="space-y-2">
              <label className="block text-sm font-semibold text-slate-800">{question.label}{question.required && <span className="mr-1 text-red-600">*</span>}</label>
              {question.hint && <p className="text-xs leading-5 text-slate-500">{question.hint}</p>}
              <Field question={question} value={answers[question.name] || (question.type === 'select_multiple' ? [] : '')}
                onChange={value => updateAnswer(question.name, value)} />
            </div>)}
          </div>
        </section>)}
        {notice && <div role="status" className={`rounded-xl p-4 text-sm ${notice.kind === 'error' ? 'bg-red-50 text-red-800' : 'bg-amber-50 text-amber-900'}`}>{notice.text}</div>}
        <button type="submit" disabled={busy} className="w-full rounded-xl bg-[#0D1B4C] px-5 py-4 font-bold text-white disabled:opacity-60">
          {busy ? 'جارٍ الإرسال...' : 'إرسال الاستبيان'}
        </button>
        <p className="pb-6 text-center text-xs text-slate-400">إدارة التدريب والتعليم المستمر — مستشفى آزال النموذجي</p>
      </form>
    </div>
  </main>;
}
