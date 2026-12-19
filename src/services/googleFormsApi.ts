import {
  GoogleFormResource,
  GoogleFormResponseItem,
  SurveyQuestion,
  SurveyTemplate,
} from '../types/survey';

const FORMS_API_BASE = 'https://forms.googleapis.com/v1/forms';

export class AuthExpiredError extends Error {
  constructor(message = 'انتهت صلاحية جلسة Google. يرجى إعادة تسجيل الدخول.') {
    super(message);
    this.name = 'AuthExpiredError';
  }
}

export function extractFormIdFromInput(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const urlMatch = trimmed.match(/\/forms\/d\/([a-zA-Z0-9_-]+)/);
  if (urlMatch && urlMatch[1]) {
    return urlMatch[1];
  }

  // Raw Form ID format
  if (/^[a-zA-Z0-9_-]{15,}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

function cleanSingleLine(text: string): string {
  return text.replace(/[\r\n]+/g, ' ').trim();
}

function buildQuestionItemPayload(
  question: SurveyQuestion,
  forceOptional: boolean
): Record<string, unknown> {
  const isConditional = Boolean(question.relevant);
  const effectiveRequired = forceOptional || isConditional ? false : question.required;

  const descriptionParts: string[] = [];
  if (question.hint) {
    descriptionParts.push(question.hint);
  }
  if (isConditional && !question.hint?.includes('أخرى')) {
    descriptionParts.push('يُعبّأ فقط في حال اختيار "أخرى" في السؤال السابق.');
  }
  if (question.type === 'integer' && question.constraintMessage && !question.hint) {
    descriptionParts.push(question.constraintMessage);
  }

  let questionBody: Record<string, unknown>;

  if (
    question.type === 'select_one' ||
    question.type === 'dropdown' ||
    question.type === 'select_multiple'
  ) {
    const choiceType =
      question.type === 'select_multiple'
        ? 'CHECKBOX'
        : question.type === 'dropdown'
          ? 'DROP_DOWN'
          : 'RADIO';

    const seen = new Set<string>();
    const options = (question.choices || [])
      .map((c) => cleanSingleLine(c.label))
      .filter((label) => {
        if (!label || seen.has(label)) return false;
        seen.add(label);
        return true;
      })
      .map((value) => ({ value }));

    if (options.length === 0) {
      options.push({ value: 'نعم' }, { value: 'لا' });
    }

    questionBody = {
      required: effectiveRequired,
      choiceQuestion: {
        type: choiceType,
        options,
      },
    };
  } else if (question.type === 'date') {
    questionBody = {
      required: effectiveRequired,
      dateQuestion: {
        includeTime: false,
        includeYear: true,
      },
    };
  } else {
    questionBody = {
      required: effectiveRequired,
      textQuestion: {
        paragraph: question.type === 'multiline',
      },
    };
  }

  const item: Record<string, unknown> = {
    title: cleanSingleLine(question.label),
    questionItem: {
      question: questionBody,
    },
  };

  if (descriptionParts.length > 0) {
    item.description = descriptionParts.join(' — ');
  }

  return item;
}

export function buildBatchUpdateRequestsFromTemplate(template: SurveyTemplate): {
  requests: Record<string, unknown>[];
  totalQuestions: number;
  totalSections: number;
} {
  const requests: Record<string, unknown>[] = [];
  let itemIndex = 0;
  let totalQuestions = 0;
  let totalSections = 0;

  requests.push({
    updateFormInfo: {
      info: {
        title: cleanSingleLine(template.title),
        description: `${template.hospitalName} — ${template.unitName}\n${template.description}`,
      },
      updateMask: 'title,description',
    },
  });

  const programSlots = Math.max(1, Math.min(3, template.programSlotsForGoogleForm || 1));

  for (const section of template.sections) {
    if (section.isRepeatable) {
      for (let slot = 1; slot <= programSlots; slot++) {
        totalSections += 1;
        const isOptionalSlot = slot > 1;
        const slotTitle =
          programSlots === 1
            ? section.title
            : isOptionalSlot
              ? `${section.title} — البرنامج التدريبي (${slot}) (اختياري)`
              : `${section.title} — البرنامج التدريبي (${slot}) (أساسي)`;

        const slotDescription = isOptionalSlot
          ? 'يُعبّأ هذا القسم فقط في حال رغبة القسم باقتراح برنامج تدريبي إضافي، وإلا يُمكن تجاوزه والانتقال للقسم التالي.'
          : section.repeatNote || section.description;

        requests.push({
          createItem: {
            item: {
              title: cleanSingleLine(slotTitle),
              description: slotDescription,
              pageBreakItem: {},
            },
            location: { index: itemIndex++ },
          },
        });

        for (const question of section.questions) {
          totalQuestions += 1;
          requests.push({
            createItem: {
              item: buildQuestionItemPayload(question, isOptionalSlot),
              location: { index: itemIndex++ },
            },
          });
        }
      }
    } else {
      totalSections += 1;
      requests.push({
        createItem: {
          item: {
            title: cleanSingleLine(section.title),
            description: section.description,
            pageBreakItem: {},
          },
          location: { index: itemIndex++ },
        },
      });

      for (const question of section.questions) {
        totalQuestions += 1;
        requests.push({
          createItem: {
            item: buildQuestionItemPayload(question, false),
            location: { index: itemIndex++ },
          },
        });
      }
    }
  }

  return { requests, totalQuestions, totalSections };
}

async function handleApiResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) {
    throw new AuthExpiredError();
  }

  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    const apiMsg = json?.error?.message || `خطأ من Google Forms API (رمز ${res.status})`;
    if (res.status === 403) {
      throw new Error(
        `لا تملك صلاحية الوصول إلى هذا النموذج أو أن Google Forms API غير مفعل لهذا الحساب. (${apiMsg})`
      );
    }
    if (res.status === 404) {
      throw new Error('لم يتم العثور على النموذج المطلوب. يرجى التأكد من صحة الرابط أو المعرّف.');
    }
    throw new Error(apiMsg);
  }

  return json as T;
}

export async function createAzalGoogleForm(
  accessToken: string,
  template: SurveyTemplate
): Promise<{
  form: GoogleFormResource;
  totalQuestions: number;
  totalSections: number;
}> {
  const createRes = await fetch(FORMS_API_BASE, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      info: {
        title: cleanSingleLine(template.title),
        documentTitle: cleanSingleLine(template.documentTitle || template.title),
      },
    }),
  });

  const createdForm = await handleApiResponse<GoogleFormResource>(createRes);
  const safeFormId = encodeURIComponent(createdForm.formId.trim());

  const { requests, totalQuestions, totalSections } =
    buildBatchUpdateRequestsFromTemplate(template);

  const batchRes = await fetch(`${FORMS_API_BASE}/${safeFormId}:batchUpdate`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      includeFormInResponse: true,
      requests,
    }),
  });

  const batchData = await handleApiResponse<{ form?: GoogleFormResource }>(batchRes);
  return {
    form: batchData.form || createdForm,
    totalQuestions,
    totalSections,
  };
}

export async function updateExistingAzalGoogleForm(
  accessToken: string,
  formId: string,
  template: SurveyTemplate
): Promise<{
  form: GoogleFormResource;
  totalQuestions: number;
  totalSections: number;
}> {
  const safeFormId = encodeURIComponent(formId.trim());
  const existingForm = await fetchGoogleForm(accessToken, formId);
  const existingCount = existingForm.items?.length ?? 0;

  const deleteRequests: Record<string, unknown>[] = [];
  for (let i = existingCount - 1; i >= 0; i--) {
    deleteRequests.push({
      deleteItem: {
        location: { index: i },
      },
    });
  }

  const { requests: createRequests, totalQuestions, totalSections } =
    buildBatchUpdateRequestsFromTemplate(template);

  const batchRes = await fetch(`${FORMS_API_BASE}/${safeFormId}:batchUpdate`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      includeFormInResponse: true,
      requests: [...deleteRequests, ...createRequests],
    }),
  });

  const batchData = await handleApiResponse<{ form?: GoogleFormResource }>(batchRes);
  return {
    form: batchData.form || existingForm,
    totalQuestions,
    totalSections,
  };
}

export async function fetchGoogleForm(
  accessToken: string,
  formId: string
): Promise<GoogleFormResource> {
  const safeFormId = encodeURIComponent(formId.trim());
  const res = await fetch(`${FORMS_API_BASE}/${safeFormId}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  return handleApiResponse<GoogleFormResource>(res);
}

export async function fetchGoogleFormResponses(
  accessToken: string,
  formId: string
): Promise<GoogleFormResponseItem[]> {
  const safeFormId = encodeURIComponent(formId.trim());
  const allResponses: GoogleFormResponseItem[] = [];
  let pageToken: string | undefined = undefined;
  let hasNextPage = true;

  while (hasNextPage) {
    const query: string = pageToken
      ? `?pageToken=${encodeURIComponent(pageToken)}`
      : '';
    const res: Response = await fetch(
      `${FORMS_API_BASE}/${safeFormId}/responses${query}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    const data: {
      responses?: GoogleFormResponseItem[];
      nextPageToken?: string;
    } = await handleApiResponse<{
      responses?: GoogleFormResponseItem[];
      nextPageToken?: string;
    }>(res);

    if (data.responses?.length) {
      allResponses.push(...data.responses);
    }
    pageToken = data.nextPageToken;
    hasNextPage = Boolean(pageToken);
  }

  return allResponses;
}
