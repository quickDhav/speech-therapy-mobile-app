import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, AppStateStatus } from 'react-native';
import {
  SEED_CASES,
  SEED_FEEDBACK,
  SEED_NOTIFICATIONS,
  SUPERVISOR_PROFILE,
  THERAPIST_PROFILE,
} from '../data/seedCases';
import { clinicalApi } from '../services/api';
import {
  requestNotificationPermissions,
  triggerLocalClinicalNotification,
} from '../services/notifications';
import { storageService } from '../services/storage';
import {
  AppNotification,
  ClinicalCase,
  FeedbackMessage,
  MediaAttachment,
  NotificationTargetScreen,
  PersistedDrafts,
  ProgressReport,
  RatingBreakdown,
  TherapyGoal,
  TherapyPlan,
  TherapySession,
  UserProfile,
  UserRole,
} from '../types/clinical';

interface ClinicalContextValue {
  isHydrated: boolean;
  isLoading: boolean;
  fetchError: string | null;
  lastSyncedAt: string | null;
  appStateStatus: AppStateStatus;
  simulateOffline: boolean;
  setSimulateOffline: (val: boolean) => void;

  role: UserRole;
  currentUser: UserProfile;
  switchRole: (nextRole: UserRole) => Promise<void>;

  cases: ClinicalCase[];
  lastOpenedCaseId: string | null;
  setLastOpenedCaseId: (id: string | null) => void;
  refreshCases: () => Promise<void>;

  allocateCase: (input: {
    patientName: string;
    age: number;
    gender: 'M' | 'F' | 'Other';
    guardianName: string;
    contactPhone: string;
    diagnosis: string;
    severity: 'Mild' | 'Moderate' | 'Severe';
  }) => Promise<ClinicalCase>;

  saveTherapyPlan: (
    caseId: string,
    goals: TherapyGoal[],
    frequencyPerWeek: number,
    durationMinutes: number,
    submitForReview: boolean
  ) => Promise<void>;

  reviewTherapyPlan: (
    caseId: string,
    decision: 'approved' | 'revision_requested',
    notes: string
  ) => Promise<void>;

  logTherapySession: (input: {
    caseId: string;
    durationMinutes: number;
    goalsAddressed: string[];
    activitiesDone: string;
    clinicalObservations: string;
    patientResponse: 'good' | 'moderate' | 'needs_support';
    attachment?: MediaAttachment;
    audioAttachment?: import('../types/clinical').AudioRecordingAttachment;
    idempotencyKey: string;
  }) => Promise<{ duplicate: boolean; milestoneReached: boolean }>;

  submitProgressReport: (input: {
    caseId: string;
    summary: string;
    goalOutcomes: string;
    recommendations: string;
  }) => Promise<void>;

  evaluateProgressReport: (input: {
    caseId: string;
    reportId: string;
    supervisorEvaluation: string;
    ratingBreakdown: RatingBreakdown;
    outcomeDecision: 'continue' | 'improved' | 'discontinued';
  }) => Promise<void>;

  feedbackByCase: Record<string, FeedbackMessage[]>;
  sendFeedbackMessage: (
    caseId: string,
    text: string,
    attachment?: MediaAttachment
  ) => Promise<void>;
  retryFeedbackMessage: (caseId: string, messageId: string) => Promise<void>;
  markCaseFeedbackRead: (caseId: string) => void;

  notifications: AppNotification[];
  unreadNotificationCount: number;
  notificationPermission: 'granted' | 'denied' | 'undetermined';
  requestNotifications: () => Promise<'granted' | 'denied' | 'undetermined'>;
  markNotificationRead: (notifId: string) => void;
  simulateIncomingSupervisorAlert: (caseId: string) => Promise<void>;

  drafts: PersistedDrafts;
  updateFeedbackDraft: (caseId: string, text: string) => void;
  updateReportDraft: (
    caseId: string,
    draft: { summary: string; goalOutcomes: string; recommendations: string }
  ) => void;
  clearReportDraft: (caseId: string) => void;
  resetDemoData: () => Promise<void>;
}

const ClinicalContext = createContext<ClinicalContextValue | undefined>(
  undefined
);

export const ClinicalProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [isHydrated, setIsHydrated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [appStateStatus, setAppStateStatus] = useState<AppStateStatus>(
    (AppState.currentState as AppStateStatus) ?? 'active'
  );
  const [simulateOffline, setSimulateOfflineState] = useState(false);

  const [role, setRole] = useState<UserRole>('therapist');
  const [cases, setCases] = useState<ClinicalCase[]>([]);
  const [feedbackByCase, setFeedbackByCase] = useState<
    Record<string, FeedbackMessage[]>
  >({});
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notificationPermission, setNotificationPermission] = useState<
    'granted' | 'denied' | 'undetermined'
  >('undetermined');
  const [lastOpenedCaseId, setLastOpenedCaseIdState] = useState<string | null>(
    null
  );
  const [drafts, setDrafts] = useState<PersistedDrafts>({
    therapyPlanDrafts: {},
    progressReportDrafts: {},
    feedbackInputDrafts: {},
  });

  // Idempotency guard for preventing duplicate session submissions
  const recentSubmissionKeysRef = useRef<Set<string>>(new Set());

  const currentUser = useMemo(
    () => (role === 'therapist' ? THERAPIST_PROFILE : SUPERVISOR_PROFILE),
    [role]
  );

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  // Hydrate persisted state from AsyncStorage and perform initial remote fetch
  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      const [
        savedRole,
        savedCases,
        savedFeedback,
        savedNotifs,
        savedLastCase,
        savedDrafts,
        savedOffline,
      ] = await Promise.all([
        storageService.getRole(),
        storageService.getCases(),
        storageService.getFeedback(),
        storageService.getNotifications(),
        storageService.getLastCaseId(),
        storageService.getDrafts(),
        storageService.getOfflineSim(),
      ]);

      if (!mounted) return;

      setRole(savedRole);
      setFeedbackByCase(savedFeedback ?? SEED_FEEDBACK);
      setNotifications(savedNotifs ?? SEED_NOTIFICATIONS);
      setLastOpenedCaseIdState(savedLastCase);
      setDrafts(savedDrafts);
      setSimulateOfflineState(savedOffline);

      // Seed local storage on first launch
      const initialCases = savedCases ?? SEED_CASES;
      if (!savedCases) await storageService.setCases(SEED_CASES);
      if (!savedFeedback) await storageService.setFeedback(SEED_FEEDBACK);
      if (!savedNotifs) await storageService.setNotifications(SEED_NOTIFICATIONS);

      setCases(initialCases);
      setIsHydrated(true);

      // Perform remote fetch with loading & error states
      setIsLoading(true);
      setFetchError(null);
      try {
        const result = await clinicalApi.fetchCases({
          simulateOffline: savedOffline,
          cachedCases: initialCases,
        });
        if (!mounted) return;
        setCases(result.cases);
        setLastSyncedAt(result.syncedAt);
      } catch (err) {
        if (!mounted) return;
        setFetchError(
          err instanceof Error ? err.message : 'Unable to reach clinical server.'
        );
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    bootstrap();
    return () => {
      mounted = false;
    };
  }, []);

  // Track AppState transitions (background / foreground) without losing state
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      setAppStateStatus(nextState);
    });
    return () => subscription.remove();
  }, []);

  const setSimulateOffline = useCallback((val: boolean) => {
    setSimulateOfflineState(val);
    storageService.setOfflineSim(val).catch(() => {});
  }, []);

  const refreshCases = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const cached = await storageService.getCases();
      const result = await clinicalApi.fetchCases({
        simulateOffline,
        cachedCases: cached ?? cases,
      });
      setCases(result.cases);
      setLastSyncedAt(result.syncedAt);
    } catch (err) {
      setFetchError(
        err instanceof Error ? err.message : 'Failed to refresh caseload.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [simulateOffline, cases]);

  const switchRole = useCallback(async (nextRole: UserRole) => {
    setRole(nextRole);
    await storageService.setRole(nextRole);
  }, []);

  const setLastOpenedCaseId = useCallback((id: string | null) => {
    setLastOpenedCaseIdState(id);
    storageService.setLastCaseId(id).catch(() => {});
  }, []);

  const persistCases = useCallback((updater: (prev: ClinicalCase[]) => ClinicalCase[]) => {
    setCases((prev) => {
      const next = updater(prev);
      storageService.setCases(next).catch(() => {});
      return next;
    });
  }, []);

  const pushNotification = useCallback(
    async (params: {
      title: string;
      body: string;
      caseId: string;
      targetScreen: NotificationTargetScreen;
      type: AppNotification['type'];
    }) => {
      const notif: AppNotification = {
        id: `notif-${Date.now()}`,
        title: params.title,
        body: params.body,
        timestamp: new Date().toISOString(),
        caseId: params.caseId,
        targetScreen: params.targetScreen,
        read: false,
        type: params.type,
      };
      setNotifications((prev) => {
        const next = [notif, ...prev];
        storageService.setNotifications(next).catch(() => {});
        return next;
      });
      await triggerLocalClinicalNotification({
        title: params.title,
        body: params.body,
        caseId: params.caseId,
        targetScreen: params.targetScreen,
      });
    },
    []
  );

  const allocateCase = useCallback(
    async (input: {
      patientName: string;
      age: number;
      gender: 'M' | 'F' | 'Other';
      guardianName: string;
      contactPhone: string;
      diagnosis: string;
      severity: 'Mild' | 'Moderate' | 'Severe';
    }): Promise<ClinicalCase> => {
      const newCase: ClinicalCase = {
        id: `case-${Date.now()}`,
        caseNumber: `AYJ-2026-${String(Math.floor(180 + Math.random() * 800))}`,
        patientName: input.patientName.trim(),
        age: input.age,
        gender: input.gender,
        guardianName: input.guardianName.trim(),
        contactPhone: input.contactPhone.trim(),
        diagnosis: input.diagnosis.trim(),
        severity: input.severity,
        allocatedAt: new Date().toISOString(),
        therapistId: THERAPIST_PROFILE.id,
        therapistName: THERAPIST_PROFILE.name,
        supervisorId: SUPERVISOR_PROFILE.id,
        supervisorName: SUPERVISOR_PROFILE.name,
        status: 'allocated',
        totalSessionsCompleted: 0,
        milestoneTarget: 10,
        sessions: [],
        progressReports: [],
        unreadFeedbackCount: 0,
      };

      persistCases((prev) => [newCase, ...prev]);

      await pushNotification({
        title: 'New Case Allocated',
        body: `${newCase.patientName} (${newCase.caseNumber}) assigned to ${newCase.therapistName}.`,
        caseId: newCase.id,
        targetScreen: 'TherapyPlan',
        type: 'allocation',
      });

      return newCase;
    },
    [persistCases, pushNotification]
  );

  const saveTherapyPlan = useCallback(
    async (
      caseId: string,
      goals: TherapyGoal[],
      frequencyPerWeek: number,
      durationMinutes: number,
      submitForReview: boolean
    ) => {
      const target = cases.find((c) => c.id === caseId);
      const nextVersion = target?.therapyPlan ? target.therapyPlan.version + 1 : 1;

      const plan: TherapyPlan = {
        id: target?.therapyPlan?.id ?? `plan-${Date.now()}`,
        caseId,
        version: nextVersion,
        goals,
        frequencyPerWeek,
        durationMinutes,
        submittedAt: submitForReview ? new Date().toISOString() : undefined,
        reviewStatus: submitForReview ? 'pending_review' : 'draft',
      };

      persistCases((prev) =>
        prev.map((c) =>
          c.id === caseId
            ? {
                ...c,
                therapyPlan: plan,
                status: submitForReview ? 'plan_pending_review' : c.status,
              }
            : c
        )
      );

      if (submitForReview && target) {
        await pushNotification({
          title: 'Therapy Plan Submitted for Review',
          body: `${target.patientName} (${target.caseNumber}) therapy plan is ready for supervisor input.`,
          caseId,
          targetScreen: 'TherapyPlan',
          type: 'plan_review',
        });
      }
    },
    [cases, persistCases, pushNotification]
  );

  const reviewTherapyPlan = useCallback(
    async (
      caseId: string,
      decision: 'approved' | 'revision_requested',
      notes: string
    ) => {
      const target = cases.find((c) => c.id === caseId);
      persistCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId || !c.therapyPlan) return c;
          return {
            ...c,
            status:
              decision === 'approved' ? 'active_therapy' : 'plan_pending_review',
            therapyPlan: {
              ...c.therapyPlan,
              reviewStatus: decision,
              supervisorNotes: notes.trim(),
              reviewedAt: new Date().toISOString(),
              reviewedBy: SUPERVISOR_PROFILE.name,
            },
          };
        })
      );

      if (target) {
        await pushNotification({
          title:
            decision === 'approved'
              ? 'Therapy Plan Approved'
              : 'Therapy Plan Revision Requested',
          body: `${target.patientName}: ${
            notes.trim() || 'Supervisor has updated the therapy plan status.'
          }`,
          caseId,
          targetScreen: 'TherapyPlan',
          type: 'plan_review',
        });
      }
    },
    [cases, persistCases, pushNotification]
  );

  const logTherapySession = useCallback(
    async (input: {
      caseId: string;
      durationMinutes: number;
      goalsAddressed: string[];
      activitiesDone: string;
      clinicalObservations: string;
      patientResponse: 'good' | 'moderate' | 'needs_support';
      attachment?: MediaAttachment;
      audioAttachment?: import('../types/clinical').AudioRecordingAttachment;
      idempotencyKey: string;
    }): Promise<{ duplicate: boolean; milestoneReached: boolean }> => {
      if (recentSubmissionKeysRef.current.has(input.idempotencyKey)) {
        return { duplicate: true, milestoneReached: false };
      }
      recentSubmissionKeysRef.current.add(input.idempotencyKey);

      const target = cases.find((c) => c.id === input.caseId);
      const nextCount = (target?.totalSessionsCompleted ?? 0) + 1;
      const milestoneReached = nextCount >= (target?.milestoneTarget ?? 10);

      const newSession: TherapySession = {
        id: `sess-${Date.now()}`,
        caseId: input.caseId,
        sessionNumber: nextCount,
        date: new Date().toISOString(),
        durationMinutes: input.durationMinutes,
        goalsAddressed: input.goalsAddressed,
        activitiesDone: input.activitiesDone.trim(),
        clinicalObservations: input.clinicalObservations.trim(),
        patientResponse: input.patientResponse,
        attachment: input.attachment,
        audioAttachment: input.audioAttachment,
        createdBy: currentUser.name,
      };

      persistCases((prev) =>
        prev.map((c) =>
          c.id === input.caseId
            ? {
                ...c,
                totalSessionsCompleted: nextCount,
                sessions: [newSession, ...c.sessions],
                status:
                  c.status === 'allocated' || c.status === 'plan_pending_review'
                    ? 'active_therapy'
                    : c.status,
              }
            : c
        )
      );

      if (milestoneReached && target && nextCount === target.milestoneTarget) {
        await pushNotification({
          title: '10-Session Milestone Reached',
          body: `${target.patientName} (${target.caseNumber}) reached 10 sessions. Prepare Progress Report for supervisor evaluation.`,
          caseId: input.caseId,
          targetScreen: 'ProgressReport',
          type: 'milestone_10',
        });
      }

      return { duplicate: false, milestoneReached };
    },
    [cases, currentUser.name, persistCases, pushNotification]
  );

  const submitProgressReport = useCallback(
    async (input: {
      caseId: string;
      summary: string;
      goalOutcomes: string;
      recommendations: string;
    }) => {
      const target = cases.find((c) => c.id === input.caseId);
      const newReport: ProgressReport = {
        id: `rep-${Date.now()}`,
        caseId: input.caseId,
        afterSessionCount: target?.totalSessionsCompleted ?? 10,
        summary: input.summary.trim(),
        goalOutcomes: input.goalOutcomes.trim(),
        recommendations: input.recommendations.trim(),
        submittedAt: new Date().toISOString(),
        evaluationStatus: 'pending',
      };

      persistCases((prev) =>
        prev.map((c) =>
          c.id === input.caseId
            ? {
                ...c,
                status: 'report_pending_eval',
                progressReports: [newReport, ...c.progressReports],
              }
            : c
        )
      );

      if (target) {
        await pushNotification({
          title: 'Progress Report Submitted',
          body: `${target.patientName} (${newReport.afterSessionCount} sessions) awaiting supervisor evaluation & clinical rating.`,
          caseId: input.caseId,
          targetScreen: 'ProgressReport',
          type: 'evaluation',
        });
      }
    },
    [cases, persistCases, pushNotification]
  );

  const evaluateProgressReport = useCallback(
    async (input: {
      caseId: string;
      reportId: string;
      supervisorEvaluation: string;
      ratingBreakdown: RatingBreakdown;
      outcomeDecision: 'continue' | 'improved' | 'discontinued';
    }) => {
      const target = cases.find((c) => c.id === input.caseId);
      const avg = Number(
        (
          (input.ratingBreakdown.planning +
            input.ratingBreakdown.execution +
            input.ratingBreakdown.documentation +
            input.ratingBreakdown.rapport) /
          4
        ).toFixed(1)
      );

      const nextStatus =
        input.outcomeDecision === 'improved'
          ? 'improved'
          : input.outcomeDecision === 'discontinued'
          ? 'discontinued'
          : 'active_therapy';

      persistCases((prev) =>
        prev.map((c) => {
          if (c.id !== input.caseId) return c;
          return {
            ...c,
            status: nextStatus,
            milestoneTarget:
              input.outcomeDecision === 'continue'
                ? c.totalSessionsCompleted + 10
                : c.milestoneTarget,
            progressReports: c.progressReports.map((r) =>
              r.id === input.reportId
                ? {
                    ...r,
                    evaluationStatus: 'evaluated',
                    supervisorEvaluation: input.supervisorEvaluation.trim(),
                    clinicalRating: avg,
                    ratingBreakdown: input.ratingBreakdown,
                    outcomeDecision: input.outcomeDecision,
                    evaluatedAt: new Date().toISOString(),
                    evaluatedBy: SUPERVISOR_PROFILE.name,
                  }
                : r
            ),
          };
        })
      );

      if (target) {
        await pushNotification({
          title: `Clinical Rating Published (${avg}/5)`,
          body: `${target.patientName}: Supervisor evaluated progress report — Case ${nextStatus.replace('_', ' ')}.`,
          caseId: input.caseId,
          targetScreen: 'ProgressReport',
          type: 'evaluation',
        });
      }
    },
    [cases, persistCases, pushNotification]
  );

  const persistFeedback = useCallback(
    (updater: (prev: Record<string, FeedbackMessage[]>) => Record<string, FeedbackMessage[]>) => {
      setFeedbackByCase((prev) => {
        const next = updater(prev);
        storageService.setFeedback(next).catch(() => {});
        return next;
      });
    },
    []
  );

  const dispatchMessageLifecycle = useCallback(
    async (caseId: string, messageId: string) => {
      try {
        await clinicalApi.dispatchAction({ simulateOffline });
        persistFeedback((prev) => ({
          ...prev,
          [caseId]: (prev[caseId] ?? []).map((m) =>
            m.id === messageId ? { ...m, status: 'sent' } : m
          ),
        }));

        setTimeout(() => {
          persistFeedback((prev) => ({
            ...prev,
            [caseId]: (prev[caseId] ?? []).map((m) =>
              m.id === messageId ? { ...m, status: 'delivered' } : m
            ),
          }));
        }, 500);
      } catch {
        persistFeedback((prev) => ({
          ...prev,
          [caseId]: (prev[caseId] ?? []).map((m) =>
            m.id === messageId ? { ...m, status: 'failed' } : m
          ),
        }));
      }
    },
    [persistFeedback, simulateOffline]
  );

  const sendFeedbackMessage = useCallback(
    async (caseId: string, text: string, attachment?: MediaAttachment) => {
      const msgId = `msg-${Date.now()}`;
      const newMsg: FeedbackMessage = {
        id: msgId,
        caseId,
        senderId: currentUser.id,
        senderName: currentUser.name,
        senderRole: currentUser.role,
        text: text.trim(),
        timestamp: new Date().toISOString(),
        status: 'sending',
        attachment,
      };

      persistFeedback((prev) => ({
        ...prev,
        [caseId]: [...(prev[caseId] ?? []), newMsg],
      }));

      await dispatchMessageLifecycle(caseId, msgId);
    },
    [currentUser, dispatchMessageLifecycle, persistFeedback]
  );

  const retryFeedbackMessage = useCallback(
    async (caseId: string, messageId: string) => {
      persistFeedback((prev) => ({
        ...prev,
        [caseId]: (prev[caseId] ?? []).map((m) =>
          m.id === messageId ? { ...m, status: 'sending' } : m
        ),
      }));
      await dispatchMessageLifecycle(caseId, messageId);
    },
    [dispatchMessageLifecycle, persistFeedback]
  );

  const markCaseFeedbackRead = useCallback(
    (caseId: string) => {
      persistCases((prev) =>
        prev.map((c) => (c.id === caseId ? { ...c, unreadFeedbackCount: 0 } : c))
      );
    },
    [persistCases]
  );

  const requestNotifications = useCallback(async () => {
    const res = await requestNotificationPermissions();
    setNotificationPermission(res.status);
    return res.status;
  }, []);

  const markNotificationRead = useCallback((notifId: string) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === notifId ? { ...n, read: true } : n));
      storageService.setNotifications(next).catch(() => {});
      return next;
    });
  }, []);

  const simulateIncomingSupervisorAlert = useCallback(
    async (caseId: string) => {
      const target = cases.find((c) => c.id === caseId);
      if (!target) return;
      const incoming: FeedbackMessage = {
        id: `msg-${Date.now()}`,
        caseId,
        senderId: SUPERVISOR_PROFILE.id,
        senderName: SUPERVISOR_PROFILE.name,
        senderRole: 'supervisor',
        text: `Clinical check-in on ${target.patientName}: Please upload the latest articulation probe chart before next session.`,
        timestamp: new Date().toISOString(),
        status: 'delivered',
      };
      persistFeedback((prev) => ({
        ...prev,
        [caseId]: [...(prev[caseId] ?? []), incoming],
      }));
      await pushNotification({
        title: `Supervisor Note: ${target.patientName}`,
        body: incoming.text,
        caseId,
        targetScreen: 'SupervisorFeedback',
        type: 'feedback',
      });
    },
    [cases, persistFeedback, pushNotification]
  );

  const updateFeedbackDraft = useCallback((caseId: string, text: string) => {
    setDrafts((prev) => {
      const next: PersistedDrafts = {
        ...prev,
        feedbackInputDrafts: { ...prev.feedbackInputDrafts, [caseId]: text },
      };
      storageService.setDrafts(next).catch(() => {});
      return next;
    });
  }, []);

  const updateReportDraft = useCallback(
    (
      caseId: string,
      draft: { summary: string; goalOutcomes: string; recommendations: string }
    ) => {
      setDrafts((prev) => {
        const next: PersistedDrafts = {
          ...prev,
          progressReportDrafts: { ...prev.progressReportDrafts, [caseId]: draft },
        };
        storageService.setDrafts(next).catch(() => {});
        return next;
      });
    },
    []
  );

  const clearReportDraft = useCallback((caseId: string) => {
    setDrafts((prev) => {
      const copy = { ...prev.progressReportDrafts };
      delete copy[caseId];
      const next: PersistedDrafts = { ...prev, progressReportDrafts: copy };
      storageService.setDrafts(next).catch(() => {});
      return next;
    });
  }, []);

  const resetDemoData = useCallback(async () => {
    await storageService.clearAll();
    await storageService.setCases(SEED_CASES);
    await storageService.setFeedback(SEED_FEEDBACK);
    await storageService.setNotifications(SEED_NOTIFICATIONS);
    setCases(SEED_CASES);
    setFeedbackByCase(SEED_FEEDBACK);
    setNotifications(SEED_NOTIFICATIONS);
    setLastOpenedCaseIdState(null);
    setSimulateOfflineState(false);
    setDrafts({
      therapyPlanDrafts: {},
      progressReportDrafts: {},
      feedbackInputDrafts: {},
    });
  }, []);

  const value: ClinicalContextValue = {
    isHydrated,
    isLoading,
    fetchError,
    lastSyncedAt,
    appStateStatus,
    simulateOffline,
    setSimulateOffline,
    role,
    currentUser,
    switchRole,
    cases,
    lastOpenedCaseId,
    setLastOpenedCaseId,
    refreshCases,
    allocateCase,
    saveTherapyPlan,
    reviewTherapyPlan,
    logTherapySession,
    submitProgressReport,
    evaluateProgressReport,
    feedbackByCase,
    sendFeedbackMessage,
    retryFeedbackMessage,
    markCaseFeedbackRead,
    notifications,
    unreadNotificationCount,
    notificationPermission,
    requestNotifications,
    markNotificationRead,
    simulateIncomingSupervisorAlert,
    drafts,
    updateFeedbackDraft,
    updateReportDraft,
    clearReportDraft,
    resetDemoData,
  };

  return (
    <ClinicalContext.Provider value={value}>
      {children}
    </ClinicalContext.Provider>
  );
};

export function useClinical(): ClinicalContextValue {
  const ctx = useContext(ClinicalContext);
  if (!ctx) {
    throw new Error('useClinical must be used within a ClinicalProvider');
  }
  return ctx;
}
