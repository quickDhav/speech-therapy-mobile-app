import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { NotificationTargetScreen } from '../types/clinical';

export interface ActiveScreenContext {
  routeName?: string;
  caseId?: string;
}

let currentActiveContext: ActiveScreenContext = {};

export function setActiveScreenContext(ctx: ActiveScreenContext): void {
  currentActiveContext = ctx;
}

export function getActiveScreenContext(): ActiveScreenContext {
  return currentActiveContext;
}

/**
 * Configures foreground notification behavior:
 * Suppresses redundant OS banners when the user is already viewing
 * the exact case & screen referenced by the notification.
 */
export function configureNotificationHandler(): void {
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const data = notification.request.content.data as
        | { caseId?: string; targetScreen?: NotificationTargetScreen }
        | undefined;

      const isAlreadyViewing =
        Boolean(data?.caseId) &&
        currentActiveContext.caseId === data?.caseId &&
        (currentActiveContext.routeName === data?.targetScreen ||
          currentActiveContext.routeName === 'CaseDetail');

      if (isAlreadyViewing) {
        return {
          shouldShowBanner: false,
          shouldShowList: false,
          shouldPlaySound: false,
          shouldSetBadge: false,
        };
      }

      return {
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      };
    },
  });
}

export async function requestNotificationPermissions(): Promise<{
  status: 'granted' | 'denied' | 'undetermined';
}> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('clinical-alerts', {
        name: 'Clinical Alerts',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }

    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) {
      return { status: 'granted' };
    }

    const requested = await Notifications.requestPermissionsAsync();
    return { status: requested.granted ? 'granted' : 'denied' };
  } catch (err) {
    console.warn('Notification permission check failed:', err);
    return { status: 'denied' };
  }
}

export async function triggerLocalClinicalNotification(params: {
  title: string;
  body: string;
  caseId: string;
  targetScreen: NotificationTargetScreen;
}): Promise<{ dispatched: boolean; suppressed: boolean }> {
  const isAlreadyViewing =
    currentActiveContext.caseId === params.caseId &&
    (currentActiveContext.routeName === params.targetScreen ||
      currentActiveContext.routeName === 'CaseDetail');

  if (isAlreadyViewing) {
    // Avoid redundant alert when the user is already viewing that content
    return { dispatched: false, suppressed: true };
  }

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: params.title,
        body: params.body,
        data: {
          caseId: params.caseId,
          targetScreen: params.targetScreen,
        },
        sound: true,
      },
      trigger: null, // Immediate delivery
    });
    return { dispatched: true, suppressed: false };
  } catch (err) {
    console.warn('Failed to schedule local notification:', err);
    return { dispatched: false, suppressed: false };
  }
}
