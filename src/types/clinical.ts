export type UserRole = 'therapist' | 'supervisor';

export interface UserProfile {
  id: string;
  name: string;
  role: UserRole;
  designation: string;
  department: string;
  registrationNo: string;
}

export type CaseStatus =
  | 'allocated'
  | 'plan_pending_review'
  | 'active_therapy'
  | 'report_pending_eval'
  | 'improved'
  | 'discontinued';

export interface TherapyGoal {
  id: string;
  domain: string; // e.g., Articulation, Expressive Language, Fluency, Pragmatics
  target: string;
  baseline: string;
  activities: string[];
  achieved: boolean;
}

export type PlanReviewStatus =
  | 'draft'
  | 'pending_review'
  | 'approved'
  | 'revision_requested';

export interface TherapyPlan {
  id: string;
  caseId: string;
  version: number;
  goals: TherapyGoal[];
  frequencyPerWeek: number;
  durationMinutes: number;
  submittedAt?: string;
  reviewStatus: PlanReviewStatus;
  supervisorNotes?: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface MediaAttachment {
  id: string;
  tempUri: string;
  persistedUri?: string;
  fileName: string;
  storageState: 'temporary' | 'persisted';
  caption?: string;
  createdAt: string;
}

export interface AudioRecordingAttachment {
  id: string;
  tempUri: string;
  persistedUri?: string;
  fileName: string;
  durationMs: number;
  storageState: 'temporary' | 'persisted';
  createdAt: string;
}

export interface TherapySession {
  id: string;
  caseId: string;
  sessionNumber: number;
  date: string;
  durationMinutes: number;
  goalsAddressed: string[];
  activitiesDone: string;
  clinicalObservations: string;
  patientResponse: 'good' | 'moderate' | 'needs_support';
  attachment?: MediaAttachment;
  audioAttachment?: AudioRecordingAttachment;
  createdBy: string;
}

export interface RatingBreakdown {
  planning: number;
  execution: number;
  documentation: number;
  rapport: number;
}

export interface ProgressReport {
  id: string;
  caseId: string;
  afterSessionCount: number;
  summary: string;
  goalOutcomes: string;
  recommendations: string;
  submittedAt: string;
  evaluationStatus: 'pending' | 'evaluated';
  supervisorEvaluation?: string;
  clinicalRating?: number; // 1-5 overall
  ratingBreakdown?: RatingBreakdown;
  outcomeDecision?: 'continue' | 'improved' | 'discontinued';
  evaluatedAt?: string;
  evaluatedBy?: string;
}

export type MessageDeliveryStatus = 'sending' | 'sent' | 'delivered' | 'failed';

export interface FeedbackMessage {
  id: string;
  caseId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  timestamp: string;
  status: MessageDeliveryStatus;
  attachment?: MediaAttachment;
}

export interface ClinicalCase {
  id: string;
  caseNumber: string;
  patientName: string;
  age: number;
  gender: 'M' | 'F' | 'Other';
  guardianName: string;
  contactPhone: string;
  diagnosis: string;
  severity: 'Mild' | 'Moderate' | 'Severe';
  allocatedAt: string;
  therapistId: string;
  therapistName: string;
  supervisorId: string;
  supervisorName: string;
  status: CaseStatus;
  totalSessionsCompleted: number;
  milestoneTarget: number;
  therapyPlan?: TherapyPlan;
  sessions: TherapySession[];
  progressReports: ProgressReport[];
  unreadFeedbackCount: number;
}

export type NotificationTargetScreen =
  | 'CaseDetail'
  | 'SupervisorFeedback'
  | 'ProgressReport'
  | 'TherapyPlan';

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  caseId: string;
  targetScreen: NotificationTargetScreen;
  read: boolean;
  type: 'allocation' | 'plan_review' | 'milestone_10' | 'feedback' | 'evaluation';
}

export interface PersistedDrafts {
  therapyPlanDrafts: Record<string, Partial<TherapyPlan>>;
  progressReportDrafts: Record<string, { summary: string; goalOutcomes: string; recommendations: string }>;
  feedbackInputDrafts: Record<string, string>;
}
