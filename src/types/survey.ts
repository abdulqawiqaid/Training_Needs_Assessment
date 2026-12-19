export type QuestionType =
  | 'text'
  | 'multiline'
  | 'select_one'
  | 'dropdown'
  | 'select_multiple'
  | 'integer'
  | 'date';

export interface ChoiceOption {
  value: string;
  label: string;
}

export interface SurveyQuestion {
  id: string;
  name: string;
  type: QuestionType;
  label: string;
  hint?: string;
  required: boolean;
  listName?: string;
  choices?: ChoiceOption[];
  constraint?: string;
  constraintMessage?: string;
  relevant?: {
    field: string;
    operator: 'equals' | 'includes';
    value: string;
  };
  appearance?: string;
  min?: number;
  max?: number;
}

export interface SurveySection {
  id: string;
  code: string;
  title: string;
  description: string;
  isRepeatable?: boolean;
  repeatNote?: string;
  questions: SurveyQuestion[];
}

export interface SurveyTemplate {
  title: string;
  documentTitle: string;
  year: string;
  hospitalName: string;
  unitName: string;
  description: string;
  programSlotsForGoogleForm: number;
  sections: SurveySection[];
}

export interface LinkedGoogleForm {
  formId: string;
  title: string;
  responderUri: string;
  editUri: string;
  linkedAt: string;
  questionCount?: number;
}

export interface GoogleFormItem {
  itemId: string;
  title?: string;
  description?: string;
  pageBreakItem?: Record<string, unknown>;
  questionItem?: {
    question: {
      questionId: string;
      required?: boolean;
      choiceQuestion?: {
        type: 'RADIO' | 'CHECKBOX' | 'DROP_DOWN';
        options: Array<{ value: string; isOther?: boolean }>;
      };
      textQuestion?: {
        paragraph?: boolean;
      };
      dateQuestion?: {
        includeTime?: boolean;
        includeYear?: boolean;
      };
    };
  };
}

export interface GoogleFormResource {
  formId: string;
  info: {
    title: string;
    documentTitle?: string;
    description?: string;
  };
  responderUri?: string;
  revisionId?: string;
  items?: GoogleFormItem[];
}

export interface GoogleFormAnswer {
  questionId: string;
  textAnswers?: {
    answers: Array<{ value: string }>;
  };
}

export interface GoogleFormResponseItem {
  responseId: string;
  createTime: string;
  lastSubmittedTime: string;
  respondentEmail?: string;
  answers?: Record<string, GoogleFormAnswer>;
}

export interface TrainingProgramDraft {
  id: string;
  program_name: string;
  program_objective: string;
  target_groups: string[];
  other_target_group: string;
  beneficiary_count: string;
  delivery_level: string;
  training_method: string;
  duration: string;
  importance: string;
  urgency: string;
  nonimplementation_impact: string[];
  expected_outcome: string;
  success_measures: string[];
  other_success_measure: string;
}

export interface SurveyDraftAnswers {
  respondent_name: string;
  job_title: string;
  department: string;
  department_other: string;
  section_name: string;
  email: string;
  phone: string;
  department_goals: string;
  required_competencies: string[];
  other_competency: string;
  current_level: string;
  target_level: string;
  need_reasons: string[];
  other_need_reason: string;
  training_programs: TrainingProgramDraft[];
  additional_notes: string;
  prepared_by: string;
  review_date: string;
}
