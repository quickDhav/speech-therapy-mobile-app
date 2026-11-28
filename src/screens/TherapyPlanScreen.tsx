import React, { useState } from 'react';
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
import { Card, PrimaryButton } from '../components/ClinicalUI';
import { useClinical } from '../context/ClinicalContext';
import { RootStackParamList } from '../navigation/types';
import { COLORS, RADIUS, SPACING } from '../theme/tokens';
import { TherapyGoal } from '../types/clinical';

type PlanRoute = RouteProp<RootStackParamList, 'TherapyPlan'>;

export const TherapyPlanScreen: React.FC = () => {
  const route = useRoute<PlanRoute>();
  const navigation = useNavigation();
  const { caseId } = route.params;
  const { cases, role, saveTherapyPlan, reviewTherapyPlan } = useClinical();

  const clinicalCase = cases.find((c) => c.id === caseId);
  const existingPlan = clinicalCase?.therapyPlan;

  const [goals, setGoals] = useState<TherapyGoal[]>(
    existingPlan?.goals ?? [
      {
        id: `g-${Date.now()}`,
        domain: 'Articulation',
        target: '',
        baseline: '',
        activities: [''],
        achieved: false,
      },
    ]
  );
  const [frequency, setFrequency] = useState(
    String(existingPlan?.frequencyPerWeek ?? 3)
  );
  const [duration, setDuration] = useState(
    String(existingPlan?.durationMinutes ?? 45)
  );
  const [supervisorNotes, setSupervisorNotes] = useState(
    existingPlan?.supervisorNotes ?? ''
  );

  if (!clinicalCase) {
    return (
      <View style={styles.center}>
        <Text>Case not found.</Text>
      </View>
    );
  }

  const addGoal = () => {
    setGoals((prev) => [
      ...prev,
      {
        id: `g-${Date.now()}`,
        domain: 'Expressive Language',
        target: '',
        baseline: '',
        activities: [''],
        achieved: false,
      },
    ]);
  };

  const updateGoal = (
    idx: number,
    patch: Partial<TherapyGoal>
  ) => {
    setGoals((prev) =>
      prev.map((g, i) => (i === idx ? { ...g, ...patch } : g))
    );
  };

  const handleSave = async (submitForReview: boolean) => {
    const validGoals = goals.filter((g) => g.target.trim().length > 0);
    if (validGoals.length === 0) {
      Alert.alert(
        'Goal Required',
        'Please enter at least one therapy goal target.'
      );
      return;
    }
    await saveTherapyPlan(
      caseId,
      validGoals,
      parseInt(frequency, 10) || 2,
      parseInt(duration, 10) || 45,
      submitForReview
    );
    Alert.alert(
      submitForReview ? 'Submitted for Review' : 'Draft Saved',
      submitForReview
        ? 'Therapy plan sent to your supervisor for clinical input.'
        : 'Draft saved locally.',
      [{ text: 'OK', onPress: () => navigation.goBack() }]
    );
  };

  const handleSupervisorDecision = async (
    decision: 'approved' | 'revision_requested'
  ) => {
    await reviewTherapyPlan(caseId, decision, supervisorNotes);
    Alert.alert(
      decision === 'approved' ? 'Plan Approved' : 'Revision Requested',
      'Therapist has been notified of your clinical input.',
      [{ text: 'OK', onPress: () => navigation.goBack() }]
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: SPACING.lg, gap: 14, paddingBottom: 40 }}
    >
      <Card>
        <Text style={styles.caseLabel}>
          {clinicalCase.patientName} · {clinicalCase.caseNumber}
        </Text>
        <Text style={styles.diagLabel}>{clinicalCase.diagnosis}</Text>
        {existingPlan ? (
          <View style={styles.statusRow}>
            <Text style={styles.statusText}>
              Plan v{existingPlan.version} · Status:{' '}
              {existingPlan.reviewStatus.replace('_', ' ').toUpperCase()}
            </Text>
          </View>
        ) : null}
        {existingPlan?.supervisorNotes ? (
          <View style={styles.noteBox}>
            <Text style={styles.noteTitle}>Supervisor Input:</Text>
            <Text style={styles.noteBody}>{existingPlan.supervisorNotes}</Text>
          </View>
        ) : null}
      </Card>

      <Card style={{ gap: 10 }}>
        <Text style={styles.sectionTitle}>Session Schedule</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.fieldLabel}>Sessions / Week</Text>
            <TextInput
              value={frequency}
              onChangeText={setFrequency}
              keyboardType="numeric"
              editable={role === 'therapist'}
              style={styles.input}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.fieldLabel}>Duration (mins)</Text>
            <TextInput
              value={duration}
              onChangeText={setDuration}
              keyboardType="numeric"
              editable={role === 'therapist'}
              style={styles.input}
            />
          </View>
        </View>
      </Card>

      <View style={styles.goalsHeader}>
        <Text style={styles.sectionTitle}>Clinical Goals & Activities</Text>
        {role === 'therapist' ? (
          <Pressable onPress={addGoal} style={styles.addGoalBtn}>
            <Ionicons name="add" size={16} color={COLORS.primary} />
            <Text style={styles.addGoalText}>Add Goal</Text>
          </Pressable>
        ) : null}
      </View>

      {goals.map((goal, idx) => (
        <Card key={goal.id} style={{ gap: 8 }}>
          <Text style={styles.goalIndex}>Goal {idx + 1}</Text>
          <Text style={styles.fieldLabel}>Clinical Domain</Text>
          <TextInput
            value={goal.domain}
            onChangeText={(t) => updateGoal(idx, { domain: t })}
            editable={role === 'therapist'}
            style={styles.input}
            placeholder="e.g. Articulation, Fluency, Expressive Language"
          />
          <Text style={styles.fieldLabel}>Measurable Target</Text>
          <TextInput
            value={goal.target}
            onChangeText={(t) => updateGoal(idx, { target: t })}
            editable={role === 'therapist'}
            multiline
            style={[styles.input, { minHeight: 56 }]}
            placeholder="e.g. Produce /s/ in initial position with 80% accuracy"
          />
          <Text style={styles.fieldLabel}>Baseline Performance</Text>
          <TextInput
            value={goal.baseline}
            onChangeText={(t) => updateGoal(idx, { baseline: t })}
            editable={role === 'therapist'}
            style={styles.input}
            placeholder="e.g. 20% accuracy in isolation"
          />
          <Text style={styles.fieldLabel}>Planned Therapy Activities</Text>
          <TextInput
            value={goal.activities.join('\n')}
            onChangeText={(t) =>
              updateGoal(idx, { activities: t.split('\n') })
            }
            editable={role === 'therapist'}
            multiline
            style={[styles.input, { minHeight: 60 }]}
            placeholder="List activities (one per line)"
          />
        </Card>
      ))}

      {role === 'therapist' ? (
        <View style={{ gap: 10 }}>
          <PrimaryButton
            label="Submit Plan to Supervisor"
            icon="send-outline"
            onPress={() => handleSave(true)}
          />
          <PrimaryButton
            label="Save as Draft"
            variant="outline"
            icon="save-outline"
            onPress={() => handleSave(false)}
          />
        </View>
      ) : (
        <Card style={{ gap: 10 }}>
          <Text style={styles.sectionTitle}>Supervisor Review & Input</Text>
          <TextInput
            value={supervisorNotes}
            onChangeText={setSupervisorNotes}
            multiline
            placeholder="Provide clinical feedback, modifications, or approval notes..."
            style={[styles.input, { minHeight: 80 }]}
          />
          <PrimaryButton
            label="Approve Therapy Plan"
            variant="secondary"
            icon="checkmark-circle-outline"
            onPress={() => handleSupervisorDecision('approved')}
          />
          <PrimaryButton
            label="Request Revision"
            variant="danger"
            icon="return-up-back-outline"
            onPress={() => handleSupervisorDecision('revision_requested')}
          />
        </Card>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  caseLabel: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  diagLabel: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  statusRow: { marginTop: 8 },
  statusText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  noteBox: {
    marginTop: 10,
    backgroundColor: COLORS.primaryLight,
    padding: 10,
    borderRadius: RADIUS.md,
  },
  noteTitle: { fontSize: 11, fontWeight: '800', color: COLORS.primaryDark },
  noteBody: { fontSize: 12, color: COLORS.textPrimary, marginTop: 2 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 4,
  },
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
  goalsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addGoalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  addGoalText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  goalIndex: { fontSize: 13, fontWeight: '800', color: COLORS.secondary },
});
