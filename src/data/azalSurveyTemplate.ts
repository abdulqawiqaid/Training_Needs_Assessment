import { SurveyTemplate, TrainingProgramDraft, SurveyDraftAnswers } from '../types/survey';

export const AZAL_LOGO_PATH = '/assets/aistudio/file_00000000d750821084fe5b0de83593d1_40f51fbd.png';

export const INITIAL_AZAL_SURVEY_TEMPLATE: SurveyTemplate = {
  title: 'استبيان الاحتياجات التدريبية لموظفي مستشفى آزال النموذجي لعام 2027',
  documentTitle: 'Azal Model Hospital - Training Needs Assessment 2027',
  year: '2027',
  hospitalName: 'مستشفى آزال النموذجي',
  unitName: 'إدارة التدريب والتعليم المستمر (CME)',
  description:
    'يهدف هذا الاستبيان الرسمي إلى حصر وتحليل الاحتياجات التدريبية والتطويرية لكافة الإدارات والأقسام في مستشفى آزال النموذجي لبناء خطة التدريب والتعليم المستمر لعام 2027 بما ينسجم مع الأهداف التشغيلية ومعايير الجودة وسلامة المرضى.',
  programSlotsForGoogleForm: 2,
  sections: [
    {
      id: 'respondent_info',
      code: '01',
      title: 'القسم الأول: البيانات التعريفية',
      description: 'معلومات مقدم الطلب والإدارة والقسم التنظيمي وبيانات التواصل الرسمية.',
      questions: [
        {
          id: 'q_respondent_name',
          name: 'respondent_name',
          type: 'text',
          label: 'اسم مقدم الطلب',
          hint: 'يُرجى كتابة الاسم الكامل.',
          required: true,
        },
        {
          id: 'q_job_title',
          name: 'job_title',
          type: 'text',
          label: 'المسمى الوظيفي',
          required: true,
        },
        {
          id: 'q_department',
          name: 'department',
          type: 'dropdown',
          label: 'الإدارة',
          required: true,
          listName: 'departments',
          appearance: 'minimal',
          choices: [
            { value: 'medical', label: 'الإدارة الطبية والخدمات السريرية' },
            { value: 'nursing', label: 'إدارة التمريض' },
            { value: 'pharmacy', label: 'إدارة الصيدلة والتموين الدوائي' },
            { value: 'labs', label: 'إدارة المختبرات وبنك الدم' },
            { value: 'radiology', label: 'إدارة الأشعة والتصوير التشخيصي' },
            { value: 'emergency_icu', label: 'قسم الطوارئ والعناية المركزة' },
            { value: 'surgery_anesthesia', label: 'قسم العمليات والتخدير' },
            { value: 'outpatient', label: 'قسم العيادات الخارجية' },
            { value: 'quality_ipc', label: 'إدارة الجودة وسلامة المرضى ومكافحة العدوى' },
            { value: 'hr_cme', label: 'إدارة الموارد البشرية والتدريب والتعليم المستمر' },
            { value: 'finance', label: 'الإدارة المالية والمحاسبة' },
            { value: 'it_his', label: 'إدارة تقنية المعلومات والأنظمة الصحية' },
            { value: 'biomedical_maint', label: 'إدارة الهندسة الطبية والصيانة' },
            { value: 'support_relations', label: 'إدارة الخدمات المساندة وعلاقات المرضى' },
            { value: 'other', label: 'أخرى (يرجى التحديد)' },
          ],
        },
        {
          id: 'q_department_other',
          name: 'department_other',
          type: 'text',
          label: 'يرجى تحديد الإدارة',
          hint: 'يُعبّأ في حال اختيار "أخرى" في سؤال الإدارة.',
          required: true,
          relevant: { field: 'department', operator: 'equals', value: 'other' },
        },
        {
          id: 'q_section_name',
          name: 'section_name',
          type: 'text',
          label: 'القسم / الوحدة',
          hint: 'اكتب اسم القسم أو الوحدة التنظيمية.',
          required: true,
        },
        {
          id: 'q_email',
          name: 'email',
          type: 'text',
          label: 'البريد الإلكتروني الرسمي',
          hint: 'اختياري. يُستخدم للتواصل بشأن الاستبيان.',
          required: false,
          constraint: ". = '' or regex(., '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$')",
          constraintMessage: 'يرجى إدخال بريد إلكتروني صحيح أو ترك الحقل فارغاً.',
        },
        {
          id: 'q_phone',
          name: 'phone',
          type: 'text',
          label: 'رقم التواصل',
          hint: 'اختياري.',
          required: false,
        },
      ],
    },
    {
      id: 'goals_gaps',
      code: '02',
      title: 'القسم الثاني: الأهداف والفجوات التدريبية',
      description: 'تحديد الأهداف التشغيلية لعام 2027 ومستويات الكفاءة الحالية والمستهدفة وأسباب الحاجة للتدريب.',
      questions: [
        {
          id: 'q_department_goals',
          name: 'department_goals',
          type: 'multiline',
          label: 'ما أبرز أهداف الإدارة أو القسم لعام 2027؟',
          hint: 'اذكر الأهداف ذات الصلة بالخطة التشغيلية أو الاستراتيجية.',
          required: true,
          appearance: 'multiline',
        },
        {
          id: 'q_required_competencies',
          name: 'required_competencies',
          type: 'select_multiple',
          label: 'ما الكفاءات والمهارات المطلوبة لتحقيق هذه الأهداف؟',
          hint: 'يمكن اختيار أكثر من إجابة.',
          required: true,
          listName: 'competencies',
          choices: [
            { value: 'clinical_skills', label: 'المهارات السريرية والتخصصية الطبية' },
            { value: 'nursing_care', label: 'الرعاية التمريضية المتقدمة وسلامة المرضى' },
            { value: 'quality_ipc', label: 'مكافحة العدوى ومعايير الجودة والاعتماد الصحي' },
            { value: 'medical_devices', label: 'تشغيل وصيانة الأجهزة والتقنيات الطبية الحديثة' },
            { value: 'digital_his', label: 'الأنظمة الصحية الإلكترونية والتحول الرقمي (HIS/EMR)' },
            { value: 'leadership', label: 'القيادة والإدارة الصحية والتخطيط التشغيلي' },
            { value: 'communication', label: 'مهارات التواصل وخدمة المرضى والعمل الجماعي' },
            { value: 'life_support', label: 'الإسعافات الأولية ودعم الحياة المتقدم (BLS / ACLS / PALS)' },
            { value: 'risk_disaster', label: 'إدارة المخاطر والطوارئ والكوارث' },
            { value: 'finance_supply', label: 'المهارات المالية والإدارية وسلاسل الإمداد' },
            { value: 'other', label: 'أخرى (يرجى التحديد)' },
          ],
        },
        {
          id: 'q_other_competency',
          name: 'other_competency',
          type: 'text',
          label: 'يرجى تحديد الكفاءة الأخرى',
          hint: 'يُعبّأ في حال اختيار "أخرى" في سؤال الكفاءات والمهارات.',
          required: true,
          relevant: { field: 'required_competencies', operator: 'includes', value: 'other' },
        },
        {
          id: 'q_current_level',
          name: 'current_level',
          type: 'select_one',
          label: 'ما مستوى كفاءة الموظفين الحالي في المهارات المطلوبة؟',
          required: true,
          listName: 'competency_level',
          choices: [
            { value: 'beginner', label: 'مبتدئ (يحتاج إلى تأسيس وإشراف مباشر)' },
            { value: 'basic', label: 'أساسي (يؤدي المهام الروتينية ويحتاج للتطوير)' },
            { value: 'intermediate', label: 'متوسط (يؤدي المهام باستقلالية مقبولة)' },
            { value: 'advanced', label: 'متقدم (كفاءة عالية مع حاجة للتحديث المستمر)' },
            { value: 'expert', label: 'خبير (قادر على التدريب وقيادة التطوير)' },
          ],
        },
        {
          id: 'q_target_level',
          name: 'target_level',
          type: 'select_one',
          label: 'ما مستوى الكفاءة المستهدف؟',
          required: true,
          listName: 'target_level',
          choices: [
            { value: 'basic', label: 'أساسي' },
            { value: 'intermediate', label: 'متوسط' },
            { value: 'advanced', label: 'متقدم' },
            { value: 'expert', label: 'خبير' },
          ],
        },
        {
          id: 'q_need_reasons',
          name: 'need_reasons',
          type: 'select_multiple',
          label: 'ما الأسباب الرئيسية للحاجة إلى التدريب؟',
          hint: 'يمكن اختيار أكثر من إجابة.',
          required: true,
          listName: 'need_reasons',
          choices: [
            { value: 'performance_gap', label: 'فجوة في الأداء الحالي أو ملاحظات تقييم الأداء' },
            { value: 'new_tech', label: 'إدخال أجهزة طبية أو أنظمة إلكترونية جديدة' },
            { value: 'protocols_update', label: 'تحديث البروتوكولات والسياسات السريرية أو الإدارية' },
            { value: 'accreditation', label: 'متطلبات معايير الجودة والاعتماد الصحي ومكافحة العدوى' },
            { value: 'new_hires', label: 'انضمام موظفين جدد أو تنقلات داخلية' },
            { value: 'service_expansion', label: 'التوسع في الخدمات أو افتتاح وحدات جديدة لعام 2027' },
            { value: 'cme', label: 'التطوير المهني المستمر والتعليم الطبي (CME)' },
            { value: 'other', label: 'أخرى (يرجى التحديد)' },
          ],
        },
        {
          id: 'q_other_need_reason',
          name: 'other_need_reason',
          type: 'text',
          label: 'يرجى تحديد السبب الآخر',
          hint: 'يُعبّأ في حال اختيار "أخرى" في أسباب الحاجة للتدريب.',
          required: true,
          relevant: { field: 'need_reasons', operator: 'includes', value: 'other' },
        },
      ],
    },
    {
      id: 'training_programs_section',
      code: '03',
      title: 'القسم الثالث: البرامج التدريبية المقترحة',
      description: 'تفاصيل البرامج التدريبية المطلوبة، الفئات المستهدفة، المدة، الأولوية، والأثر المتوقع.',
      isRepeatable: true,
      repeatNote:
        'أضف سجلاً مستقلاً لكل برنامج تدريبي مقترح باستخدام خيار إضافة سجل. يمكن إدخال أكثر من برنامج للقسم نفسه.',
      questions: [
        {
          id: 'q_program_name',
          name: 'program_name',
          type: 'text',
          label: 'اسم البرنامج التدريبي',
          required: true,
        },
        {
          id: 'q_program_objective',
          name: 'program_objective',
          type: 'multiline',
          label: 'الهدف من البرنامج التدريبي',
          hint: 'ما المهارة أو الفجوة التي سيعالجها البرنامج؟',
          required: true,
          appearance: 'multiline',
        },
        {
          id: 'q_target_groups',
          name: 'target_groups',
          type: 'select_multiple',
          label: 'الفئات الوظيفية المستهدفة',
          hint: 'يمكن اختيار أكثر من فئة.',
          required: true,
          listName: 'target_groups',
          choices: [
            { value: 'consultants', label: 'الأطباء الاستشاريون والأخصائيون' },
            { value: 'residents', label: 'الأطباء المقيمون والعامون' },
            { value: 'nursing', label: 'الكادر التمريضي والقبالة' },
            { value: 'pharmacy', label: 'الصيادلة وفنيو الصيدلة' },
            { value: 'allied_health', label: 'فنيو المختبرات والأشعة والتخصصات المساندة' },
            { value: 'biomedical', label: 'المهندسون الطبيون وفنيو الصيانة' },
            { value: 'admin_finance', label: 'الكادر الإداري والمالي والموارد البشرية' },
            { value: 'reception_relations', label: 'موظفو الاستقبال وعلاقات المرضى' },
            { value: 'leadership', label: 'القيادات ورؤساء الأقسام ومديرو الإدارات' },
            { value: 'other', label: 'أخرى (يرجى التحديد)' },
          ],
        },
        {
          id: 'q_other_target_group',
          name: 'other_target_group',
          type: 'text',
          label: 'يرجى تحديد الفئة الأخرى',
          hint: 'يُعبّأ في حال اختيار "أخرى" في الفئات المستهدفة.',
          required: true,
          relevant: { field: 'target_groups', operator: 'includes', value: 'other' },
        },
        {
          id: 'q_beneficiary_count',
          name: 'beneficiary_count',
          type: 'integer',
          label: 'عدد الموظفين المستهدفين',
          hint: 'أدخل عدداً صحيحاً من 1 إلى 10000.',
          required: true,
          constraint: '. >= 1 and . <= 10000',
          constraintMessage: 'أدخل عدداً صحيحاً من 1 إلى 10000.',
          min: 1,
          max: 10000,
        },
        {
          id: 'q_delivery_level',
          name: 'delivery_level',
          type: 'select_one',
          label: 'مستوى تنفيذ البرنامج',
          required: true,
          listName: 'delivery_level',
          choices: [
            { value: 'foundational', label: 'تأسيسي (مستوى أول)' },
            { value: 'intermediate', label: 'متوسط (تطبيقي)' },
            { value: 'advanced', label: 'متقدم (تخصصي)' },
            { value: 'refresher', label: 'تنشيطي / تحديث معلومات' },
          ],
        },
        {
          id: 'q_training_method',
          name: 'training_method',
          type: 'select_one',
          label: 'نوع التدريب',
          required: true,
          listName: 'training_method',
          choices: [
            { value: 'inhouse_course', label: 'دورة تدريبية حضورية داخل المستشفى' },
            { value: 'workshop_sim', label: 'ورشة عمل تطبيقية / محاكاة سريرية' },
            { value: 'ojt', label: 'تدريب على رأس العمل (On-the-Job Training)' },
            { value: 'external_center', label: 'دورة تدريبية خارجية / مركز متخصص' },
            { value: 'online', label: 'تدريب إلكتروني عن بُعد (أونلاين)' },
            { value: 'blended', label: 'تدريب مدمج (حضوري + إلكتروني)' },
          ],
        },
        {
          id: 'q_duration',
          name: 'duration',
          type: 'select_one',
          label: 'المدة التدريبية المقترحة',
          required: true,
          listName: 'duration',
          choices: [
            { value: '1_day', label: 'يوم واحد (4 – 6 ساعات)' },
            { value: '2_3_days', label: 'يومان إلى 3 أيام' },
            { value: '1_week', label: 'أسبوع تدريبي (4 – 5 أيام)' },
            { value: '2_weeks', label: 'أسبوعان' },
            { value: 'extended', label: 'برنامج ممتد (أكثر من أسبوعين)' },
          ],
        },
        {
          id: 'q_importance',
          name: 'importance',
          type: 'select_one',
          label: 'أهمية البرنامج',
          required: true,
          listName: 'priority',
          choices: [
            { value: 'critical', label: 'حرج / أولوية قصوى' },
            { value: 'high', label: 'عالي الأهمية' },
            { value: 'medium', label: 'متوسط الأهمية' },
            { value: 'low', label: 'منخفض الأهمية' },
          ],
        },
        {
          id: 'q_urgency',
          name: 'urgency',
          type: 'select_one',
          label: 'موعد الحاجة إلى تنفيذ البرنامج',
          required: true,
          listName: 'urgency',
          choices: [
            { value: 'q1_2027', label: 'فوري (الربع الأول 2027)' },
            { value: 'q2_2027', label: 'قريب المدى (الربع الثاني 2027)' },
            { value: 'q3_2027', label: 'متوسط المدى (الربع الثالث 2027)' },
            { value: 'q4_2027', label: 'نهاية العام (الربع الرابع 2027)' },
          ],
        },
        {
          id: 'q_nonimplementation_impact',
          name: 'nonimplementation_impact',
          type: 'select_multiple',
          label: 'ما أثر عدم تنفيذ التدريب؟',
          hint: 'يمكن اختيار أكثر من إجابة.',
          required: true,
          listName: 'nonimplementation_impact',
          choices: [
            { value: 'patient_safety', label: 'التأثير على سلامة المرضى وجودة الرعاية الصحية' },
            { value: 'low_efficiency', label: 'انخفاض كفاءة وإنتاجية الفريق' },
            { value: 'compliance_risk', label: 'مخاطر عدم الامتثال لمعايير الجودة والاعتماد' },
            { value: 'tech_failure', label: 'تعثر تشغيل أجهزة أو أنظمة جديدة' },
            { value: 'higher_errors', label: 'زيادة الأخطاء الطبية أو الإدارية وتكاليف التشغيل' },
            { value: 'plan_delay', label: 'تأخر تحقيق أهداف الخطة التشغيلية لعام 2027' },
          ],
        },
        {
          id: 'q_expected_outcome',
          name: 'expected_outcome',
          type: 'multiline',
          label: 'ما النتيجة المتوقعة من تنفيذ البرنامج؟',
          required: true,
          appearance: 'multiline',
        },
        {
          id: 'q_success_measures',
          name: 'success_measures',
          type: 'select_multiple',
          label: 'كيف يمكن قياس نجاح التدريب؟',
          hint: 'يمكن اختيار أكثر من إجابة.',
          required: true,
          listName: 'success_measures',
          choices: [
            { value: 'pre_post_test', label: 'اختبارات قبلية وبعدية (Pre/Post Assessment)' },
            { value: 'practical_eval', label: 'تقييم الأداء العملي والسريري بعد التدريب' },
            { value: 'kpi_improvement', label: 'تحسن مؤشرات الجودة وسلامة المرضى (KPIs)' },
            { value: 'error_reduction', label: 'انخفاض نسبة الأخطاء أو الشكاوى' },
            { value: 'supervisor_eval', label: 'تقييم الرؤساء المباشرين خلال 3 أشهر' },
            { value: 'satisfaction_action', label: 'استبيان رضا المتدربين وتطبيق خطة عمل' },
            { value: 'other', label: 'أخرى (يرجى التحديد)' },
          ],
        },
        {
          id: 'q_other_success_measure',
          name: 'other_success_measure',
          type: 'text',
          label: 'يرجى تحديد وسيلة القياس الأخرى',
          hint: 'يُعبّأ في حال اختيار "أخرى" في وسائل قياس النجاح.',
          required: true,
          relevant: { field: 'success_measures', operator: 'includes', value: 'other' },
        },
      ],
    },
    {
      id: 'final_notes',
      code: '04',
      title: 'القسم الرابع: الملاحظات والاعتماد الداخلي',
      description: 'ملاحظات إضافية ومراجعة واعتماد رئيس القسم أو مدير الإدارة.',
      questions: [
        {
          id: 'q_additional_notes',
          name: 'additional_notes',
          type: 'multiline',
          label: 'ملاحظات أو مقترحات إضافية',
          hint: 'اختياري.',
          required: false,
          appearance: 'multiline',
        },
        {
          id: 'q_prepared_by',
          name: 'prepared_by',
          type: 'text',
          label: 'اسم رئيس القسم / مدير الإدارة',
          required: true,
        },
        {
          id: 'q_review_date',
          name: 'review_date',
          type: 'date',
          label: 'تاريخ مراجعة الاحتياج من رئيس القسم',
          required: true,
        },
      ],
    },
  ],
};

export function createEmptyProgramDraft(): TrainingProgramDraft {
  return {
    id: `prog_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    program_name: '',
    program_objective: '',
    target_groups: [],
    other_target_group: '',
    beneficiary_count: '',
    delivery_level: '',
    training_method: '',
    duration: '',
    importance: '',
    urgency: '',
    nonimplementation_impact: [],
    expected_outcome: '',
    success_measures: [],
    other_success_measure: '',
  };
}

export function createInitialDraftAnswers(): SurveyDraftAnswers {
  return {
    respondent_name: '',
    job_title: '',
    department: '',
    department_other: '',
    section_name: '',
    email: '',
    phone: '',
    department_goals: '',
    required_competencies: [],
    other_competency: '',
    current_level: '',
    target_level: '',
    need_reasons: [],
    other_need_reason: '',
    training_programs: [createEmptyProgramDraft()],
    additional_notes: '',
    prepared_by: '',
    review_date: new Date().toISOString().slice(0, 10),
  };
}

export function generateXlsFormCsv(template: SurveyTemplate): string {
  const rows: string[][] = [
    [
      'type',
      'name',
      'label::Arabic',
      'hint::Arabic',
      'required',
      'constraint',
      'constraint_message::Arabic',
      'appearance',
      'relevant',
    ],
    ['start', 'start', 'وقت بدء الاستجابة', '', '', '', '', '', ''],
    ['end', 'end', 'وقت انتهاء الاستجابة', '', '', '', '', '', ''],
    ['today', 'submission_date', 'تاريخ تعبئة الاستبيان', '', '', '', '', '', ''],
  ];

  for (const section of template.sections) {
    rows.push(['begin_group', section.id, section.title, '', '', '', '', '', '']);
    if (section.isRepeatable) {
      if (section.repeatNote) {
        rows.push(['note', 'program_repeat_note', section.repeatNote, '', '', '', '', '', '']);
      }
      rows.push(['begin_repeat', 'training_programs', 'بيانات البرنامج التدريبي', '', '', '', '', '', '']);
    }

    for (const q of section.questions) {
      let xlsType = 'text';
      if (q.type === 'select_one' || q.type === 'dropdown') {
        xlsType = `select_one ${q.listName || q.name}`;
      } else if (q.type === 'select_multiple') {
        xlsType = `select_multiple ${q.listName || q.name}`;
      } else if (q.type === 'integer') {
        xlsType = 'integer';
      } else if (q.type === 'date') {
        xlsType = 'date';
      }

      let relevantStr = '';
      if (q.relevant) {
        if (q.relevant.operator === 'equals') {
          relevantStr = `\${${q.relevant.field}} = '${q.relevant.value}'`;
        } else {
          relevantStr = `selected(\${${q.relevant.field}}, '${q.relevant.value}')`;
        }
      }

      rows.push([
        xlsType,
        q.name,
        q.label,
        q.hint || '',
        q.required ? 'yes' : '',
        q.constraint || '',
        q.constraintMessage || '',
        q.appearance || (q.type === 'multiline' ? 'multiline' : ''),
        relevantStr,
      ]);
    }

    if (section.isRepeatable) {
      rows.push(['end_repeat', 'end_training_programs', '', '', '', '', '', '', '']);
    }
    rows.push(['end_group', `end_${section.id}`, '', '', '', '', '', '', '']);
  }

  const escapeCsv = (cell: string) => {
    if (/[",\r\n]/.test(cell)) {
      return `"${cell.replace(/"/g, '""')}"`;
    }
    return cell;
  };

  return '\uFEFF' + rows.map((r) => r.map(escapeCsv).join(',')).join('\r\n');
}
