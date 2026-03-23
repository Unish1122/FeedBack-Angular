// ─── Auth ──────────────────────────────────────────────────────────────────
export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

// Backend returns: { success: true, data: { token: "..." } }
export interface AuthResponse {
  token: string;
}

export interface AuthUser {
  userId: number;
  username: string;
  email: string;
  role: 'Admin' | 'Creator';
  exp: number;
}

// ─── Backend envelope ──────────────────────────────────────────────────────
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

// ─── Pagination ────────────────────────────────────────────────────────────
// Backend PaginatedResult<T>
export interface PaginatedResult<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

// ─── Survey ────────────────────────────────────────────────────────────────
export type SurveyStatus = 'Draft' | 'Active' | 'Closed';

// Backend: SurveyListDto (from GetAll)
export interface SurveyListItem {
  id: number;
  title: string;
  status: string;
  publicToken: string;
  responseCount: number;
  currentVersion: number;
  createdAt: string;
  createdBy: number;
  creatorName: string;
}

// Backend: SurveyResponseDto (from GetById / Create / Update)
export interface Survey {
  id: number;
  title: string;
  description: string;
  publicToken: string;
  status: string;
  startDate?: string;
  endDate?: string;
  allowAnonymous: boolean;
  createdBy: number;
  creatorName: string;
  currentVersion: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSurveyRequest {
  title: string;
  description: string;
  allowAnonymous: boolean;
  startDate?: string | null;
  endDate?: string | null;
}

export interface UpdateSurveyRequest {
  title: string;
  description: string;
  allowAnonymous: boolean;
  startDate?: string | null;
  endDate?: string | null;
}

// ─── Questions ─────────────────────────────────────────────────────────────
export type QuestionType = 'ShortText' | 'LongText' | 'SingleChoice' | 'MultipleChoice' | 'RatingScale';

// Backend: OptionResponseDto
export interface QuestionOption {
  id: number;
  text: string;
  order: number;
}

// Backend: QuestionResponseDto
export interface Question {
  id: number;
  text: string;
  type: string;
  isRequired: boolean;
  order: number;
  options: QuestionOption[];
}

// Backend: CreateQuestionDto
export interface CreateQuestionRequest {
  text: string;
  type: string;
  isRequired: boolean;
  order: number;
  options: { text: string; order: number }[];
}

// Backend: UpdateQuestionDto (uses CreateOptionDto for options — no id)
export interface UpdateQuestionRequest {
  text: string;
  type: string;
  isRequired: boolean;
  order: number;
  options: { text: string; order: number }[];
}

// ─── Public Survey ─────────────────────────────────────────────────────────
// Backend: PublicSurveyDto
export interface PublicSurvey {
  title: string;
  description: string;
  allowAnonymous: boolean;
  versionId: number;
  questions: PublicQuestion[];
}

// Backend: PublicQuestionDto
export interface PublicQuestion {
  id: number;
  text: string;
  type: string;
  isRequired: boolean;
  order: number;
  options: QuestionOption[];
}

// ─── Responses ─────────────────────────────────────────────────────────────
// Backend: SubmitResponseDto
export interface SubmitResponseRequest {
  surveyVersionId: number;           // REQUIRED by backend
  answers: SubmitAnswerRequest[];
}

// Backend: SubmitAnswerDto
export interface SubmitAnswerRequest {
  questionId: number;
  selectedOptionId?: number;         // SingleChoice — singular int
  textValue?: string;                // ShortText / LongText
  ratingValue?: number;              // RatingScale
  selectedOptionIds?: number[];      // MultipleChoice — list
}

// Backend: AnswerDto
export interface AnswerDto {
  questionId: number;
  questionText: string;
  questionType: string;
  selectedOptionId?: number;
  selectedOptionText?: string;
  textValue?: string;
  ratingValue?: number;
  selectedOptionIds?: number[];
}

// Backend: ResponseListDto
export interface SurveyResponseRecord {
  id: number;
  surveyVersionId: number;
  versionNumber: number;
  userId?: number;
  username?: string;
  submittedAt: string;
  answers: AnswerDto[];
}

// ─── Analytics ─────────────────────────────────────────────────────────────
// Backend: SurveyAnalyticsDto — note field is "questions" not "questionAnalytics"
export interface SurveyAnalytics {
  surveyId: number;
  surveyTitle: string;
  totalResponses: number;
  questions: QuestionAnalytic[];        // backend field name: Questions
  dateWiseCounts: DateWiseCount[];
}

// Backend: QuestionAnalyticsDto
export interface QuestionAnalytic {
  questionId: number;
  questionText: string;
  questionType: string;
  averageRating?: number | null;
  optionDistributions: OptionDistribution[];   // backend: OptionDistributions
  textResponses: string[];                     // backend: TextResponses
}

// Backend: OptionDistributionDto
export interface OptionDistribution {
  optionId: number;
  optionText: string;
  count: number;
  percentage: number;
}

export interface DateWiseCount {
  date: string;
  count: number;
}

// ─── Users ─────────────────────────────────────────────────────────────────
// Backend: UserResponseDto
export interface AppUser {
  id: number;
  username: string;
  email: string;
  role: string;
  createdAt: string;
  surveyCount: number;
  responseCount: number;
}

// Backend: UpdateUserRoleDto — role is plain string
export interface UpdateRoleRequest {
  role: string;
}

export type UserRole = 'Admin' | 'Creator';

// ─── Toast ─────────────────────────────────────────────────────────────────
export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}

// ─── Audit ─────────────────────────────────────────────────────────────────
export interface AuditLog {
  id: string;
  userId?: number;
  username: string;
  action: string;
  entityName: string;
  entityId?: string;
  changes?: string;
  ipAddress?: string;
  correlationId?: string;
  timestamp: string;
}

export interface AuditMeta {
  actions: string[];
  entities: string[];
}