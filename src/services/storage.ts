import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AppNotification,
  ClinicalCase,
  FeedbackMessage,
  PersistedDrafts,
  UserRole,
} from '../types/clinical';

const KEYS = {
  USER_ROLE: '@vaanicare/user_role',
  CASES: '@vaanicare/cases_v1',
  FEEDBACK: '@vaanicare/feedback_v1',
  NOTIFICATIONS: '@vaanicare/notifications_v1',
  LAST_CASE_ID: '@vaanicare/last_opened_case',
  DRAFTS: '@vaanicare/drafts_v1',
  OFFLINE_SIM: '@vaanicare/offline_sim',
};

const EMPTY_DRAFTS: PersistedDrafts = {
  therapyPlanDrafts: {},
  progressReportDrafts: {},
  feedbackInputDrafts: {},
};

export async function loadJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch (err) {
    console.warn(`AsyncStorage parse error for ${key}:`, err);
    return fallback;
  }
}

export async function saveJson<T>(key: string, value: T): Promise<void> {
  try {
    const serialized = JSON.stringify(value);
    await AsyncStorage.setItem(key, serialized);
  } catch (err) {
    console.warn(`AsyncStorage stringify/save error for ${key}:`, err);
    throw err;
  }
}

export const storageService = {
  getRole: () => loadJson<UserRole>(KEYS.USER_ROLE, 'therapist'),
  setRole: (role: UserRole) => saveJson<UserRole>(KEYS.USER_ROLE, role),

  getCases: () => loadJson<ClinicalCase[] | null>(KEYS.CASES, null),
  setCases: (cases: ClinicalCase[]) => saveJson<ClinicalCase[]>(KEYS.CASES, cases),

  getFeedback: () =>
    loadJson<Record<string, FeedbackMessage[]> | null>(KEYS.FEEDBACK, null),
  setFeedback: (feedback: Record<string, FeedbackMessage[]>) =>
    saveJson<Record<string, FeedbackMessage[]>>(KEYS.FEEDBACK, feedback),

  getNotifications: () =>
    loadJson<AppNotification[] | null>(KEYS.NOTIFICATIONS, null),
  setNotifications: (notifs: AppNotification[]) =>
    saveJson<AppNotification[]>(KEYS.NOTIFICATIONS, notifs),

  getLastCaseId: () => loadJson<string | null>(KEYS.LAST_CASE_ID, null),
  setLastCaseId: (caseId: string | null) =>
    saveJson<string | null>(KEYS.LAST_CASE_ID, caseId),

  getDrafts: () => loadJson<PersistedDrafts>(KEYS.DRAFTS, EMPTY_DRAFTS),
  setDrafts: (drafts: PersistedDrafts) => saveJson<PersistedDrafts>(KEYS.DRAFTS, drafts),

  getOfflineSim: () => loadJson<boolean>(KEYS.OFFLINE_SIM, false),
  setOfflineSim: (offline: boolean) => saveJson<boolean>(KEYS.OFFLINE_SIM, offline),

  clearAll: async () => {
    await AsyncStorage.multiRemove(Object.values(KEYS));
  },
};
