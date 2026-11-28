import React, { useEffect } from 'react';
import {
  createNavigationContainerRef,
  NavigationContainer,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { useClinical } from '../context/ClinicalContext';
import { CaseDetailScreen } from '../screens/CaseDetailScreen';
import { CaseListScreen } from '../screens/CaseListScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { ProgressReportScreen } from '../screens/ProgressReportScreen';
import { SessionLogScreen } from '../screens/SessionLogScreen';
import { SupervisorFeedbackScreen } from '../screens/SupervisorFeedbackScreen';
import { TherapyPlanScreen } from '../screens/TherapyPlanScreen';
import { COLORS } from '../theme/tokens';
import { NotificationTargetScreen } from '../types/clinical';
import { MainTabParamList, RootStackParamList } from './types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const MainTabs: React.FC = () => {
  const { unreadNotificationCount } = useClinical();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          borderTopColor: COLORS.border,
          backgroundColor: COLORS.surface,
          height: 60,
          paddingBottom: 6,
        },
        tabBarIcon: ({ color, size, focused }) => {
          const iconMap: Record<
            keyof MainTabParamList,
            keyof typeof Ionicons.glyphMap
          > = {
            Dashboard: focused ? 'grid' : 'grid-outline',
            Cases: focused ? 'folder-open' : 'folder-open-outline',
            Alerts: focused ? 'notifications' : 'notifications-outline',
          };
          return <Ionicons name={iconMap[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ title: 'Overview' }}
      />
      <Tab.Screen
        name="Cases"
        component={CaseListScreen}
        options={{ title: 'Cases' }}
      />
      <Tab.Screen
        name="Alerts"
        component={NotificationsScreen}
        options={{
          title: 'Alerts',
          tabBarBadge:
            unreadNotificationCount > 0 ? unreadNotificationCount : undefined,
        }}
      />
    </Tab.Navigator>
  );
};

export const RootNavigator: React.FC = () => {
  // Deep-link navigation when user taps an OS notification (Criterion 6)
  useEffect(() => {
    const subscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const data = response.notification.request.content.data as
          | { caseId?: string; targetScreen?: NotificationTargetScreen }
          | undefined;

        if (data?.caseId && data?.targetScreen && navigationRef.isReady()) {
          navigationRef.navigate(data.targetScreen, { caseId: data.caseId });
        }
      });

    return () => subscription.remove();
  }, []);

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.primary },
          headerTintColor: COLORS.white,
          headerTitleStyle: { fontWeight: '700' },
          headerBackTitle: 'Back',
        }}
      >
        <Stack.Screen
          name="MainTabs"
          component={MainTabs}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="CaseDetail"
          component={CaseDetailScreen}
          options={{ title: 'Clinical Case Record' }}
        />
        <Stack.Screen
          name="TherapyPlan"
          component={TherapyPlanScreen}
          options={{ title: 'Therapy Plan & Review' }}
        />
        <Stack.Screen
          name="SessionLog"
          component={SessionLogScreen}
          options={{ title: 'Log Therapy Session' }}
        />
        <Stack.Screen
          name="ProgressReport"
          component={ProgressReportScreen}
          options={{ title: 'Progress Report & Rating' }}
        />
        <Stack.Screen
          name="SupervisorFeedback"
          component={SupervisorFeedbackScreen}
          options={{ title: 'Clinical Supervision Thread' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
