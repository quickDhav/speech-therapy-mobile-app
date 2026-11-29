import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import {
  Card,
  PrimaryButton,
  StarRatingRow,
} from '../components/ClinicalUI';
import { useClinical } from '../context/ClinicalContext';
import { RootStackParamList } from '../navigation/types';
import { setActiveScreenContext } from '../services/notifications';
import { exportService } from '../services/export';
import { COLORS, RADIUS, SPACING } from '../theme/tokens';
import { ProgressReport } from '../types/clinical';

type ReportRoute = RouteProp<RootStackParamList, 'ProgressReport'>;

export const ProgressReportScreen: React.FC = () => {
  const route = useRoute<ReportRoute>();
  const navigation = useNavigation();
  const { caseId } = route.params;
  const {
    cases,
    role,
    drafts,
    updateReportDraft,
    clearReportDraft,
    submitProgressReport,
    evaluateProgressReport,
  } = useClinical();

  const clinicalCase = cases.find((c) => c.id === caseId);
  const existingDraft = drafts.progressReportDrafts[caseId];

  const [summary, setSummary] = useState(existingDraft?.summary ?? '');
  const [goalOutcomes, setGoalOutcomes] = useState(
    existingDraft?.goalOutcomes ?? ''
  );
  const [recommendations, setRecommendations] = useState(
    existingDraft?.recommendations ?? ''
  );

  // Supervisor evaluation state
  const [evalNotes, setEvalNotes] = useState('');
  const [planningScore, setPlanningScore] = useState(5);
  const [executionScore, setExecutionScore] = useState(4);
  const [docScore, setDocScore] = useState(5);
  const [rapportScore, setRapportScore] = useState(4);
  const [outcome, setOutcome] = useState<
    'continue' | 'improved' | 'discontinued'
  >('continue');

  useEffect(() => {
    setActiveScreenContext({ routeName: 'ProgressReport', caseId });
    return () => setActiveScreenContext({});
  }, [caseId]);

  if (!clinicalCase) {
    return (
      <View style={styles.center}>
        <Text>Case not found.</Text>
      </View>
    );
  }

  const handleShareReport = async (report: ProgressReport) => {
    try {
      await exportService.exportAndSharePdf(clinicalCase, report);
    } catch {
      Alert.alert('Export Error', 'Unable to generate or share report PDF.');
    }
  };

  const handleDraftChange = (
    next: Partial<{
      summary: string;
      goalOutcomes: string;
      recommendations: string;
    }>
  ) => {
    const merged = {
      summary: next.summary ?? summary,
      goalOutcomes: next.goalOutcomes ?? goalOutcomes,
      recommendations: next.recommendations ?? recommendations,
    };
    setSummary(merged.summary);
    setGoalOutcomes(merged.goalOutcomes);
    setRecommendations(merged.recommendations);
    updateReportDraft(caseId, merged);
  };

  const handleSubmitReport = async () => {
    if (!summary.trim() || !goalOutcomes.trim()) {
      Alert.alert(
        'Missing Fields',
        'Please complete the clinical summary and goal outcomes.'
      );
      return;
    }
    await submitProgressReport({
      caseId,
      summary,
      goalOutcomes,
      recommendations,
    });
    clearReportDraft(caseId);
    Alert.alert(
      'Progress Report Submitted',
      'Sent to Supervisor for clinical evaluation and rating.',
      [{ text: 'OK', onPress: () => navigation.goBack() }]
    );
  };

  const pendingReport = clinicalCase.progressReports.find(
    (r) => r.evaluationStatus === 'pending'
  );

  const handleEvaluate = async (reportId: string) => {
    if (!evalNotes.trim()) {
      Alert.alert(
        'Evaluation Required',
        'Please enter supervisor evaluation remarks.'
      );
      return;
    }
    await evaluateProgressReport({
      caseId,
      reportId,
      supervisorEvaluation: evalNotes,
      ratingBreakdown: {
        planning: planningScore,
        execution: executionScore,
        documentation: docScore,
        rapport: rapportScore,
      },
      outcomeDecision: outcome,
    });
    Alert.alert(
      'Clinical Rating Saved',
      'The progress report evaluation and clinical rating have been recorded.',
      [{ text: 'OK', onPress: () => navigation.goBack() }]
    );
  };

  const sessionsNeeded = Math.max(
    0,
    clinicalCase.milestoneTarget - clinicalCase.totalSessionsCompleted
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: SPACING.lg, gap: 14, paddingBottom: 40 }}
    >
      <Card>
        <Text style={styles.title}>{clinicalCase.patientName}</Text>
        <Text style={styles.sub}>
          Sessions Completed: {clinicalCase.totalSessionsCompleted}/
          {clinicalCase.milestoneTarget}
        </Text>
        {sessionsNeeded > 0 ? (
          <View style={styles.infoBox}>
            <Ionicons name="information-circle" size={18} color={COLORS.info} />
            <Text style={styles.infoText}>
              Standard AYJNISHD(D) protocol recommends at least 10 therapy
              sessions before submitting a Progress Report ({sessionsNeeded}{' '}
              remaining).
            </Text>
          </View>
        ) : null}
      </Card>

      {/* Therapist Submission Form */}
      {role === 'therapist' ? (
        <Card style={{ gap: 10 }}>
          <View style={styles.draftRow}>
            <Text style={styles.sectionTitle}>New Progress Report</Text>
            <Text style={styles.draftBadge}>Auto-saved Draft</Text>
          </View>
          <Text style={styles.fieldLabel}>Overall Clinical Summary *</Text>
          <TextInput
            value={summary}
            onChangeText={(t) => handleDraftChange({ summary: t })}
            multiline
            placeholder="Summarize therapy progression across the 10 sessions..."
            style={[styles.input, { minHeight: 80 }]}
          />
          <Text style={styles.fieldLabel}>Goal-wise Outcomes *</Text>
          <TextInput
            value={goalOutcomes}
            onChangeText={(t) => handleDraftChange({ goalOutcomes: t })}
            multiline
            placeholder="Detail baseline vs current accuracy for each goal..."
            style={[styles.input, { minHeight: 80 }]}
          />
          <Text style={styles.fieldLabel}>Recommendations / Next Cycle</Text>
          <TextInput
            value={recommendations}
            onChangeText={(t) => handleDraftChange({ recommendations: t })}
            multiline
            placeholder="Recommend continuation, goal modification, or discharge..."
            style={[styles.input, { minHeight: 68 }]}
          />
          <PrimaryButton
            label="Submit Progress Report"
            icon="document-attach-outline"
            onPress={handleSubmitReport}
          />
        </Card>
      ) : null}

      {/* Supervisor Evaluation Panel */}
      {role === 'supervisor' && pendingReport ? (
        <Card style={{ gap: 10 }}>
          <Text style={styles.sectionTitle}>
            Supervisor Evaluation & Clinical Rating
          </Text>
          <View style={styles.reportPreview}>
            <Text style={styles.previewLabel}>
              Report after {pendingReport.afterSessionCount} sessions
            </Text>
            <Text style={styles.previewText}>{pendingReport.summary}</Text>
            <Text style={styles.previewSub}>{pendingReport.goalOutcomes}</Text>
          </View>

          <StarRatingRow
            label="Therapy Planning"
            value={planningScore}
            onChange={setPlanningScore}
          />
          <StarRatingRow
            label="Session Execution"
            value={executionScore}
            onChange={setExecutionScore}
          />
          <StarRatingRow
            label="Documentation"
            value={docScore}
            onChange={setDocScore}
          />
          <StarRatingRow
            label="Patient Rapport"
            value={rapportScore}
            onChange={setRapportScore}
          />

          <Text style={styles.fieldLabel}>Case Outcome Decision</Text>
          <View style={styles.outcomeRow}>
            {(
              [
                { key: 'continue', label: 'Continue (+10)' },
                { key: 'improved', label: 'Improved' },
                { key: 'discontinued', label: 'Discontinued' },
              ] as const
            ).map((opt) => (
              <Pressable
                key={opt.key}
                onPress={() => setOutcome(opt.key)}
                style={[
                  styles.outcomeChip,
                  outcome === opt.key && styles.outcomeChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.outcomeText,
                    outcome === opt.key && { color: COLORS.white },
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.fieldLabel}>Supervisor Evaluation Notes *</Text>
          <TextInput
            value={evalNotes}
            onChangeText={setEvalNotes}
            multiline
            placeholder="Provide clinical evaluation feedback for the therapist..."
            style={[styles.input, { minHeight: 80 }]}
          />
          <PrimaryButton
            label="Publish Clinical Rating"
            variant="secondary"
            icon="star-outline"
            onPress={() => handleEvaluate(pendingReport.id)}
          />
        </Card>
      ) : null}

      {/* Historical Reports */}
      <Text style={styles.sectionTitle}>
        Submitted Reports ({clinicalCase.progressReports.length})
      </Text>
      {clinicalCase.progressReports.map((rep) => (
        <Card key={rep.id} style={{ gap: 6 }}>
          <View style={styles.repHeader}>
            <Text style={styles.repTitle}>
              Post-{rep.afterSessionCount} Sessions Report
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.repStatus}>
                {rep.evaluationStatus === 'evaluated'
                  ? `Rated ${rep.clinicalRating}/5`
                  : 'Pending Eval'}
              </Text>
              <Pressable onPress={() => handleShareReport(rep)} hitSlop={6}>
                <Ionicons name="share-outline" size={18} color={COLORS.primary} />
              </Pressable>
            </View>
          </View>
          <Text style={styles.repBody}>{rep.summary}</Text>
          <Text style={styles.repSub}>Outcomes: {rep.goalOutcomes}</Text>
          {rep.supervisorEvaluation ? (
            <View style={styles.evalBox}>
              <Text style={styles.evalTitle}>
                Supervisor ({rep.evaluatedBy}):
              </Text>
              <Text style={styles.evalBody}>{rep.supervisorEvaluation}</Text>
            </View>
          ) : null}
        </Card>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  sub: { fontSize: 13, color: COLORS.primary, fontWeight: '700', marginTop: 3 },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.infoBg,
    padding: 10,
    borderRadius: RADIUS.md,
    marginTop: 10,
  },
  infoText: { flex: 1, fontSize: 12, color: '#075985' },
  draftRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  draftBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.secondary,
    backgroundColor: COLORS.secondaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  fieldLabel: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.surfaceMuted,
  },
  reportPreview: {
    backgroundColor: COLORS.surfaceMuted,
    padding: 10,
    borderRadius: RADIUS.md,
    gap: 4,
  },
  previewLabel: { fontSize: 11, fontWeight: '800', color: COLORS.primary },
  previewText: { fontSize: 13, color: COLORS.textPrimary },
  previewSub: { fontSize: 12, color: COLORS.textSecondary },
  outcomeRow: { flexDirection: 'row', gap: 8 },
  outcomeChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  outcomeChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  outcomeText: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },
  repHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  repTitle: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  repStatus: { fontSize: 12, fontWeight: '800', color: COLORS.secondary },
  repBody: { fontSize: 13, color: COLORS.textPrimary },
  repSub: { fontSize: 12, color: COLORS.textSecondary },
  evalBox: {
    backgroundColor: COLORS.successBg,
    padding: 10,
    borderRadius: RADIUS.sm,
    marginTop: 4,
  },
  evalTitle: { fontSize: 11, fontWeight: '800', color: '#065F46' },
  evalBody: { fontSize: 12, color: '#065F46', marginTop: 2 },
});
