import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, ErrorBanner, StatusBadge } from '../components/ClinicalUI';
import { useClinical } from '../context/ClinicalContext';
import { RootStackParamList } from '../navigation/types';
import { COLORS, RADIUS, SPACING } from '../theme/tokens';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const {
    role,
    currentUser,
    switchRole,
    cases,
    isLoading,
    fetchError,
    refreshCases,
    lastOpenedCaseId,
    lastSyncedAt,
    appStateStatus,
    simulateOffline,
    setSimulateOffline,
    notificationPermission,
    requestNotifications,
    resetDemoData,
  } = useClinical();

  const stats = useMemo(() => {
    const active = cases.filter((c) => c.status === 'active_therapy').length;
    const planReview = cases.filter(
      (c) => c.status === 'plan_pending_review' || c.status === 'allocated'
    ).length;
    const reportDue = cases.filter(
      (c) =>
        c.status === 'report_pending_eval' ||
        (c.totalSessionsCompleted >= c.milestoneTarget &&
          c.status === 'active_therapy')
    ).length;
    const improved = cases.filter((c) => c.status === 'improved').length;
    return { total: cases.length, active, planReview, reportDue, improved };
  }, [cases]);

  const lastCase = useMemo(
    () => cases.find((c) => c.id === lastOpenedCaseId) ?? null,
    [cases, lastOpenedCaseId]
  );

  const actionQueue = useMemo(() => {
    if (role === 'supervisor') {
      return cases.filter(
        (c) =>
          c.status === 'plan_pending_review' ||
          c.status === 'report_pending_eval'
      );
    }
    return cases.filter(
      (c) =>
        c.status === 'allocated' ||
        c.totalSessionsCompleted >= c.milestoneTarget ||
        c.therapyPlan?.reviewStatus === 'revision_requested'
    );
  }, [cases, role]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.logoMark}>
              <Ionicons name="medical" size={22} color={COLORS.white} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.orgTag}>AYJNISHD(D) · MSJ&E</Text>
              <Text style={styles.appTitle}>VaaniCare SLT Portal</Text>
            </View>
            <View style={styles.appStatePill}>
              <View style={styles.onlineDot} />
              <Text style={styles.appStateText}>{appStateStatus}</Text>
            </View>
          </View>

          {/* Role Switcher */}
          <View style={styles.roleSwitcher}>
            <Pressable
              onPress={() => switchRole('therapist')}
              style={[
                styles.roleTab,
                role === 'therapist' && styles.roleTabActive,
              ]}
            >
              <Ionicons
                name="person-outline"
                size={15}
                color={role === 'therapist' ? COLORS.white : COLORS.textSecondary}
              />
              <Text
                style={[
                  styles.roleTabText,
                  role === 'therapist' && styles.roleTabTextActive,
                ]}
              >
                Student Therapist
              </Text>
            </Pressable>
            <Pressable
              onPress={() => switchRole('supervisor')}
              style={[
                styles.roleTab,
                role === 'supervisor' && styles.roleTabActive,
              ]}
            >
              <Ionicons
                name="shield-checkmark-outline"
                size={15}
                color={role === 'supervisor' ? COLORS.white : COLORS.textSecondary}
              />
              <Text
                style={[
                  styles.roleTabText,
                  role === 'supervisor' && styles.roleTabTextActive,
                ]}
              >
                Supervisor
              </Text>
            </Pressable>
          </View>

          <View style={styles.userStrip}>
            <Text style={styles.userName}>{currentUser.name}</Text>
            <Text style={styles.userMeta}>
              {currentUser.designation} · {currentUser.registrationNo}
            </Text>
          </View>
        </View>

        {fetchError ? (
          <ErrorBanner message={fetchError} onRetry={refreshCases} />
        ) : null}

        {isLoading ? (
          <View style={styles.syncRow}>
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text style={styles.syncText}>Syncing clinical caseload...</Text>
          </View>
        ) : lastSyncedAt ? (
          <Text style={styles.syncDoneText}>
            Synced {new Date(lastSyncedAt).toLocaleTimeString()}
          </Text>
        ) : null}

        {/* Notification permission prompt if not granted */}
        {notificationPermission !== 'granted' ? (
          <Card style={styles.permCard}>
            <View style={styles.permRow}>
              <Ionicons
                name="notifications-outline"
                size={22}
                color={COLORS.primary}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.permTitle}>Enable Clinical Alerts</Text>
                <Text style={styles.permBody}>
                  Receive alerts for 10-session milestones, plan approvals, and
                  supervisor feedback.
                </Text>
              </View>
              <Pressable
                onPress={requestNotifications}
                style={styles.permBtn}
              >
                <Text style={styles.permBtnText}>Allow</Text>
              </Pressable>
            </View>
          </Card>
        ) : null}

        {/* Resume Last Opened Case (AsyncStorage persistence) */}
        {lastCase ? (
          <Pressable
            onPress={() =>
              navigation.navigate('CaseDetail', { caseId: lastCase.id })
            }
            style={({ pressed }) => [
              styles.resumeBanner,
              pressed && { opacity: 0.9 },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.resumeLabel}>RESUME LAST OPENED CASE</Text>
              <Text style={styles.resumeTitle}>
                {lastCase.patientName} · {lastCase.caseNumber}
              </Text>
              <Text style={styles.resumeSub}>{lastCase.diagnosis}</Text>
            </View>
            <Ionicons
              name="arrow-forward-circle"
              size={28}
              color={COLORS.white}
            />
          </Pressable>
        ) : null}

        {/* KPI Grid */}
        <Text style={styles.sectionTitle}>Caseload Overview</Text>
        <View style={styles.kpiGrid}>
          <View style={[styles.kpiBox, { borderLeftColor: COLORS.primary }]}>
            <Text style={styles.kpiValue}>{stats.total}</Text>
            <Text style={styles.kpiLabel}>Total Cases</Text>
          </View>
          <View style={[styles.kpiBox, { borderLeftColor: COLORS.secondary }]}>
            <Text style={styles.kpiValue}>{stats.active}</Text>
            <Text style={styles.kpiLabel}>Active Therapy</Text>
          </View>
          <View style={[styles.kpiBox, { borderLeftColor: COLORS.warning }]}>
            <Text style={styles.kpiValue}>{stats.reportDue}</Text>
            <Text style={styles.kpiLabel}>10-Sess. Eval Due</Text>
          </View>
          <View style={[styles.kpiBox, { borderLeftColor: COLORS.success }]}>
            <Text style={styles.kpiValue}>{stats.improved}</Text>
            <Text style={styles.kpiLabel}>Improved</Text>
          </View>
        </View>

        {/* Action Queue */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {role === 'supervisor'
              ? 'Pending Supervisor Reviews'
              : 'Your Clinical Priorities'}
          </Text>
          <Pressable onPress={() => navigation.navigate('MainTabs', { screen: 'Cases' })}>
            <Text style={styles.linkText}>View All</Text>
          </Pressable>
        </View>

        {actionQueue.length === 0 ? (
          <Card>
            <Text style={styles.emptyText}>
              All assigned clinical items are up to date.
            </Text>
          </Card>
        ) : (
          actionQueue.map((item) => (
            <Pressable
              key={item.id}
              onPress={() =>
                navigation.navigate('CaseDetail', { caseId: item.id })
              }
              style={({ pressed }) => [
                styles.queueItem,
                pressed && { opacity: 0.85 },
              ]}
            >
              <View style={{ flex: 1 }}>
                <View style={styles.queueTop}>
                  <Text style={styles.queueName}>{item.patientName}</Text>
                  <StatusBadge status={item.status} />
                </View>
                <Text style={styles.queueSub}>
                  {item.caseNumber} · {item.diagnosis}
                </Text>
                <Text style={styles.queueMeta}>
                  Sessions: {item.totalSessionsCompleted}/{item.milestoneTarget}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={COLORS.textMuted}
              />
            </Pressable>
          ))
        )}

        {/* Network & Diagnostics Controls */}
        <Text style={[styles.sectionTitle, { marginTop: SPACING.xl }]}>
          Clinical Sync & Demo Controls
        </Text>
        <Card style={{ gap: 12 }}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>Simulate Offline / Failure</Text>
              <Text style={styles.switchSub}>
                Test remote fetch error, retry banner, and failed message retry
              </Text>
            </View>
            <Switch
              value={simulateOffline}
              onValueChange={setSimulateOffline}
              trackColor={{ false: COLORS.borderStrong, true: COLORS.danger }}
            />
          </View>
          <View style={styles.divider} />
          <Pressable onPress={resetDemoData} style={styles.resetRow}>
            <Ionicons name="refresh-outline" size={18} color={COLORS.primary} />
            <Text style={styles.resetText}>Reset Demo Clinical Data</Text>
          </Pressable>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: SPACING.lg, paddingBottom: 36 },
  header: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logoMark: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orgTag: {
    color: '#A7F3D0',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  appTitle: { color: COLORS.white, fontSize: 19, fontWeight: '800' },
  appStatePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    gap: 5,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34D399',
  },
  appStateText: { color: COLORS.white, fontSize: 10, fontWeight: '700' },
  roleSwitcher: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: RADIUS.md,
    padding: 3,
    marginTop: SPACING.md,
  },
  roleTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    gap: 6,
  },
  roleTabActive: { backgroundColor: COLORS.secondary },
  roleTabText: { color: '#CBD5E1', fontSize: 12, fontWeight: '700' },
  roleTabTextActive: { color: COLORS.white },
  userStrip: { marginTop: SPACING.md },
  userName: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  userMeta: { color: '#CBD5E1', fontSize: 11, marginTop: 2 },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: SPACING.md,
  },
  syncText: { fontSize: 12, color: COLORS.primary, fontWeight: '600' },
  syncDoneText: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginBottom: SPACING.md,
    textAlign: 'right',
  },
  permCard: { marginBottom: SPACING.md, backgroundColor: COLORS.primaryLight },
  permRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  permTitle: { fontSize: 13, fontWeight: '700', color: COLORS.primaryDark },
  permBody: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  permBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
  },
  permBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  resumeBanner: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
    gap: 12,
  },
  resumeLabel: {
    color: '#CCFBF1',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  resumeTitle: { color: COLORS.white, fontSize: 15, fontWeight: '800', marginTop: 2 },
  resumeSub: { color: '#E2E8F0', fontSize: 12, marginTop: 2 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
    marginTop: SPACING.md,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  linkText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: SPACING.md,
  },
  kpiBox: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  kpiValue: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  kpiLabel: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  queueItem: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    gap: 8,
  },
  queueTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  queueName: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  queueSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3 },
  queueMeta: { fontSize: 11, color: COLORS.primary, fontWeight: '600', marginTop: 4 },
  emptyText: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  switchTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  switchSub: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  divider: { height: 1, backgroundColor: COLORS.border },
  resetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  resetText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
});
