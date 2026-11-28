import { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  Dashboard: undefined;
  Cases: undefined;
  Alerts: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  CaseDetail: { caseId: string };
  TherapyPlan: { caseId: string };
  SessionLog: { caseId: string };
  ProgressReport: { caseId: string };
  SupervisorFeedback: { caseId: string };
};
