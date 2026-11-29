import React, { useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Card,
  ClinicalCycleStepper,
  StatusBadge,
} from '../components/ClinicalUI';
import { useClinical } from '../context/ClinicalContext';
import { RootStackParamList } from '../navigation/types';
import { setActiveScreenContext } from '../services/notifications';
import { audioService } from '../services/audio';
import { COLORS, RADIUS, SPACING } from '../theme/tokens';
import { TherapySession } from '../types/clinical';

type DetailRoute = RouteProp<RootStackParamList, 'CaseDetail'>;
type NavProp = NativeStackNavigationProp<RootStackParamList>;

export const CaseDetailScreen: React.FC = () => {
  const route = useRoute<DetailRoute>();
  const navigation = useNavigation<NavProp>();
  const { caseId } = route.params;
  const { cases, setLastOpenedCaseId, role } = useClinical();

  const clinicalCase = cases.find((c) => c.id === caseId);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);

  useEffect(() => {
    setLastOpenedCaseId(caseId);
    setActiveScreenContext({ routeName: 'CaseDetail', caseId });
    return () => setActiveScreenContext({});
  }, [caseId, setLastOpenedCaseId]);

  if (!clinicalCase) {
    return (
      <View style={styles.missingWrap}>
        <Text style={styles.missingText}>Clinical case not found.</Text>
      </View>
    );
  }

  const latestReport = clinicalCase.progressReports[0];
  const milestoneReached =
    clinicalCase.totalSessionsCompleted >= clinicalCase.milestoneTarget;

  const handleTogglePlayAudio = async (sessionId: string, uri: string) => {
    if (playingAudioId === sessionId) {
      await audioService.stopSound();
      setPlayingAudioId(null);
    } else {
      setPlayingAudioId(sessionId);
      await audioService.playSound(uri, () => {
        setPlayingAudioId(null);
      });
    }
  };

  const renderSession = ({ item }: { item: TherapySession }) => (
    <Card style={styles.sessionCard}>
      <View style={styles.sessionTop}>
        <Text style={styles.sessionNum}>Session #{item.sessionNumber}</Text>
        <Text style={styles.sessionDate}>
          {new Date(item.date).toLocaleDateString()} · {item.durationMinutes} min
        </Text>
      </View>
      <Text style={styles.sessionActivities}>{item.activitiesDone}</Text>
      <Text style={styles.sessionObs}>{item.clinicalObservations}</Text>
      {item.audioAttachment ? (
        <View style={styles.attachRow}>
          <Pressable
            onPress={() =>
              handleTogglePlayAudio(
                item.id,
                item.audioAttachment?.persistedUri || item.audioAttachment!.tempUri
              )
            }
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}
          >
            <Ionicons
              name={playingAudioId === item.id ? 'pause-circle' : 'play-circle'}
              size={24}
              color={COLORS.primary}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.attachName}>{item.audioAttachment.fileName}</Text>
              <Text style={{ fontSize: 10, color: COLORS.textMuted }}>
                Speech Trial Audio ({item.audioAttachment.storageState})
              </Text>
            </View>
          </Pressable>
        </View>
      ) : null}

      {item.attachment ? (
        <View style={styles.attachRow}>
          <Image
            source={{
              uri: item.attachment.persistedUri || item.attachment.tempUri,
            }}
            style={styles.attachThumb}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.attachName}>{item.attachment.fileName}</Text>
            <View style={styles.storagePill}>
              <Text style={styles.storagePillText}>
                {item.attachment.storageState === 'persisted'
                  ? 'Persisted in Case Record'
                  : 'Temporary Reference'}
              </Text>
            </View>
          </View>
        </View>
      ) : null}
    </Card>
  );

  const ListHeader = () => (
    <View style={{ gap: 12, marginBottom: 12 }}>
      {/* Patient Header Card */}
      <Card>
        <View style={styles.headerTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.caseNo}>{clinicalCase.caseNumber}</Text>
            <Text style={styles.patientTitle}>
              {clinicalCase.patientName}, {clinicalCase.age} yrs (
              {clinicalCase.gender})
            </Text>
          </View>
          <StatusBadge status={clinicalCase.status} />
        </View>
        <Text style={styles.diagText}>{clinicalCase.diagnosis}</Text>
        <Text style={styles.metaLine}>
          Severity: {clinicalCase.severity} · Guardian:{' '}
          {clinicalCase.guardianName}
        </Text>
        <Text style={styles.metaLine}>
          Therapist: {clinicalCase.therapistName} · Supervisor:{' '}
          {clinicalCase.supervisorName}
        </Text>

        <View style={styles.divider} />
        <ClinicalCycleStepper
          status={clinicalCase.status}
          sessionsCount={clinicalCase.totalSessionsCompleted}
          milestoneTarget={clinicalCase.milestoneTarget}
        />
      </Card>

      {/* 10-Session Milestone Callout */}
      {milestoneReached &&
      clinicalCase.status !== 'improved' &&
      clinicalCase.status !== 'discontinued' ? (
        <Pressable
          onPress={() => navigation.navigate('ProgressReport', { caseId })}
          style={styles.milestoneBanner}
        >
          <Ionicons name="ribbon" size={22} color={COLORS.warning} />
          <View style={{ flex: 1 }}>
            <Text style={styles.milestoneTitle}>
              10-Session Milestone Reached
            </Text>
            <Text style={styles.milestoneSub}>
              {role === 'supervisor'
                ? 'Evaluate progress report and assign clinical rating.'
                : 'Submit progress report for supervisor clinical evaluation.'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.warning} />
        </Pressable>
      ) : null}

      {/* Latest Clinical Rating Badge if evaluated */}
      {latestReport?.evaluationStatus === 'evaluated' ? (
        <Card style={{ backgroundColor: COLORS.successBg, borderColor: '#6EE7B7' }}>
          <View style={styles.ratingHeader}>
            <Ionicons name="star" size={20} color="#D97706" />
            <Text style={styles.ratingTitle}>
              Supervisor Clinical Rating: {latestReport.clinicalRating}/5
            </Text>
          </View>
          <Text style={styles.ratingNotes}>
            {latestReport.supervisorEvaluation}
          </Text>
        </Card>
      ) : null}

      {/* 4 Clinical Workflow Action Tiles */}
      <View style={styles.actionGrid}>
        <Pressable
          onPress={() => navigation.navigate('TherapyPlan', { caseId })}
          style={styles.actionTile}
        >
          <Ionicons
            name="document-text-outline"
            size={22}
            color={COLORS.primary}
          />
          <Text style={styles.actionTitle}>Therapy Plan</Text>
          <Text style={styles.actionSub}>
            {clinicalCase.therapyPlan
              ? clinicalCase.therapyPlan.reviewStatus.replace('_', ' ')
              : 'Not created'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => navigation.navigate('SessionLog', { caseId })}
          style={styles.actionTile}
        >
          <Ionicons
            name="add-circle-outline"
            size={22}
            color={COLORS.secondary}
          />
          <Text style={styles.actionTitle}>Log Session</Text>
          <Text style={styles.actionSub}>
            {clinicalCase.totalSessionsCompleted} recorded
          </Text>
        </Pressable>

        <Pressable
          onPress={() => navigation.navigate('ProgressReport', { caseId })}
          style={styles.actionTile}
        >
          <Ionicons name="analytics-outline" size={22} color={COLORS.warning} />
          <Text style={styles.actionTitle}>Progress Report</Text>
          <Text style={styles.actionSub}>
            {clinicalCase.progressReports.length > 0
              ? `${clinicalCase.progressReports.length} submitted`
              : 'Post-10 sessions'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => navigation.navigate('SupervisorFeedback', { caseId })}
          style={styles.actionTile}
        >
          <Ionicons name="chatbubbles-outline" size={22} color={COLORS.info} />
          <Text style={styles.actionTitle}>Clinical Chat</Text>
          <Text style={styles.actionSub}>Supervisor feedback</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionHeading}>
        Therapy Session History ({clinicalCase.sessions.length})
      </Text>
    </View>
  );

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 32 }}
      data={clinicalCase.sessions}
      keyExtractor={(s) => s.id}
      renderItem={renderSession}
      ListHeaderComponent={ListHeader}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      ListEmptyComponent={
        <Card>
          <Text style={styles.emptySessions}>
            No therapy sessions logged yet. Prepare & approve the Therapy Plan,
            then tap "Log Session".
          </Text>
        </Card>
      }
    />
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  missingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  missingText: { fontSize: 15, color: COLORS.textSecondary },
  headerTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  caseNo: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  patientTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  diagText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: 8,
  },
  metaLine: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3 },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 12 },
  milestoneBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.warningBg,
    borderColor: '#FCD34D',
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: 10,
  },
  milestoneTitle: { fontSize: 13, fontWeight: '800', color: '#92400E' },
  milestoneSub: { fontSize: 11, color: '#92400E', marginTop: 2 },
  ratingHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ratingTitle: { fontSize: 14, fontWeight: '800', color: '#065F46' },
  ratingNotes: { fontSize: 12, color: '#065F46', marginTop: 4 },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  actionTile: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  actionTitle: { fontSize: 13, fontWeight: '800', color: COLORS.textPrimary },
  actionSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    textTransform: 'capitalize',
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  sessionCard: { padding: SPACING.md, gap: 6 },
  sessionTop: { flexDirection: 'row', justifyContent: 'space-between' },
  sessionNum: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  sessionDate: { fontSize: 11, color: COLORS.textMuted },
  sessionActivities: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  sessionObs: { fontSize: 12, color: COLORS.textSecondary },
  attachRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
    backgroundColor: COLORS.surfaceMuted,
    padding: 8,
    borderRadius: RADIUS.sm,
  },
  attachThumb: { width: 48, height: 48, borderRadius: 8 },
  attachName: { fontSize: 12, fontWeight: '600', color: COLORS.textPrimary },
  storagePill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    marginTop: 4,
  },
  storagePillText: { fontSize: 10, fontWeight: '700', color: COLORS.success },
  emptySessions: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});
