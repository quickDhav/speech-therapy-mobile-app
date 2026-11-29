import React, { useRef, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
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
import { mediaService } from '../services/media';
import { audioService } from '../services/audio';
import { COLORS, RADIUS, SPACING } from '../theme/tokens';
import { AudioRecordingAttachment, MediaAttachment } from '../types/clinical';

type SessionRoute = RouteProp<RootStackParamList, 'SessionLog'>;

export const SessionLogScreen: React.FC = () => {
  const route = useRoute<SessionRoute>();
  const navigation = useNavigation();
  const { caseId } = route.params;
  const { cases, logTherapySession } = useClinical();

  const clinicalCase = cases.find((c) => c.id === caseId);
  const idempotencyKeyRef = useRef(`session-${caseId}-${Date.now()}`);

  const [duration, setDuration] = useState(
    String(clinicalCase?.therapyPlan?.durationMinutes ?? 45)
  );
  const [activitiesDone, setActivitiesDone] = useState('');
  const [observations, setObservations] = useState('');
  const [responseLevel, setResponseLevel] = useState<
    'good' | 'moderate' | 'needs_support'
  >('good');
  const [selectedGoalIds, setSelectedGoalIds] = useState<string[]>(
    clinicalCase?.therapyPlan?.goals.map((g) => g.id) ?? []
  );

  // Media preview & permission state (Criterion 5)
  const [tempMedia, setTempMedia] = useState<MediaAttachment | null>(null);
  const [mediaCaption, setMediaCaption] = useState('');
  const [permissionWarning, setPermissionWarning] = useState<{
    message: string;
    revoked: boolean;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Audio recording state
  const [isRecording, setIsRecording] = useState(false);
  const [tempAudio, setTempAudio] = useState<AudioRecordingAttachment | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  if (!clinicalCase) {
    return (
      <View style={styles.center}>
        <Text>Case not found.</Text>
      </View>
    );
  }

  const toggleGoal = (goalId: string) => {
    setSelectedGoalIds((prev) =>
      prev.includes(goalId)
        ? prev.filter((id) => id !== goalId)
        : [...prev, goalId]
    );
  };

  const handleToggleRecordAudio = async () => {
    if (isRecording) {
      const recorded = await audioService.stopRecording();
      setIsRecording(false);
      if (recorded) {
        setTempAudio(recorded);
      }
    } else {
      const granted = await audioService.requestAudioPermission();
      if (!granted) {
        Alert.alert('Microphone Permission', 'Microphone permission is required to record speech samples.');
        return;
      }
      try {
        await audioService.startRecording();
        setIsRecording(true);
      } catch (err) {
        Alert.alert('Recording Failed', 'Unable to start audio recording.');
      }
    }
  };

  const handlePlayTempAudio = async () => {
    if (!tempAudio) return;
    if (isPlayingAudio) {
      await audioService.stopSound();
      setIsPlayingAudio(false);
    } else {
      setIsPlayingAudio(true);
      await audioService.playSound(tempAudio.tempUri, () => {
        setIsPlayingAudio(false);
      });
    }
  };

  const handlePickMedia = async (source: 'camera' | 'gallery') => {
    setPermissionWarning(null);
    const result = await mediaService.pickClinicalMedia(source);

    if (result.outcome === 'denied' || result.outcome === 'revoked') {
      setPermissionWarning({
        message:
          result.message ??
          'Permission is needed to attach clinical session evidence.',
        revoked: result.outcome === 'revoked',
      });
      return;
    }

    if (!result.cancelled && result.attachment) {
      // Hold as TEMPORARY reference for preview before saving
      setTempMedia(result.attachment);
    }
  };

  const handleSaveSession = async () => {
    if (!activitiesDone.trim() || !observations.trim()) {
      Alert.alert(
        'Incomplete Documentation',
        'Please document the therapy activities and clinical observations.'
      );
      return;
    }

    setSubmitting(true);
    try {
      let persistedAttachment: MediaAttachment | undefined;
      if (tempMedia) {
        // Promote temporary URI -> persisted app documentDirectory URI
        persistedAttachment = await mediaService.persistMediaAttachment(
          tempMedia,
          mediaCaption
        );
      }

      let persistedAudio: AudioRecordingAttachment | undefined;
      if (tempAudio) {
        persistedAudio = await audioService.persistAudio(tempAudio);
      }

      const res = await logTherapySession({
        caseId,
        durationMinutes: parseInt(duration, 10) || 45,
        goalsAddressed: selectedGoalIds,
        activitiesDone,
        clinicalObservations: observations,
        patientResponse: responseLevel,
        attachment: persistedAttachment,
        audioAttachment: persistedAudio,
        idempotencyKey: idempotencyKeyRef.current,
      });

      if (res.duplicate) {
        Alert.alert(
          'Duplicate Prevented',
          'This session was already recorded.'
        );
        return;
      }

      Alert.alert(
        res.milestoneReached
          ? '10-Session Milestone Reached!'
          : 'Session Recorded',
        res.milestoneReached
          ? 'You have completed 10 sessions! You can now submit the Progress Report for supervisor evaluation.'
          : `Session #${clinicalCase.totalSessionsCompleted + 1} saved to case record.`,
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={{ padding: SPACING.lg, gap: 14, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <Card>
          <Text style={styles.headerTitle}>
            Session #{clinicalCase.totalSessionsCompleted + 1} ·{' '}
            {clinicalCase.patientName}
          </Text>
          <Text style={styles.headerSub}>
            Progress toward Progress Report:{' '}
            {clinicalCase.totalSessionsCompleted}/{clinicalCase.milestoneTarget}{' '}
            sessions
          </Text>
        </Card>

        {clinicalCase.therapyPlan?.goals.length ? (
          <Card style={{ gap: 8 }}>
            <Text style={styles.sectionTitle}>Goals Addressed</Text>
            {clinicalCase.therapyPlan.goals.map((g) => {
              const active = selectedGoalIds.includes(g.id);
              return (
                <Pressable
                  key={g.id}
                  onPress={() => toggleGoal(g.id)}
                  style={[styles.goalRow, active && styles.goalRowActive]}
                >
                  <Ionicons
                    name={active ? 'checkbox' : 'square-outline'}
                    size={20}
                    color={active ? COLORS.primary : COLORS.textMuted}
                  />
                  <Text style={styles.goalText}>
                    [{g.domain}] {g.target}
                  </Text>
                </Pressable>
              );
            })}
          </Card>
        ) : null}

        <Card style={{ gap: 10 }}>
          <Text style={styles.sectionTitle}>Clinical Documentation</Text>
          <Text style={styles.fieldLabel}>Duration (minutes)</Text>
          <TextInput
            value={duration}
            onChangeText={setDuration}
            keyboardType="numeric"
            style={styles.input}
          />
          <Text style={styles.fieldLabel}>Activities Conducted *</Text>
          <TextInput
            value={activitiesDone}
            onChangeText={setActivitiesDone}
            multiline
            placeholder="Describe therapeutic tasks, cues, and stimuli used..."
            style={[styles.input, { minHeight: 72 }]}
          />
          <Text style={styles.fieldLabel}>Clinical Observations & Accuracy *</Text>
          <TextInput
            value={observations}
            onChangeText={setObservations}
            multiline
            placeholder="Record trial accuracy, error patterns, and home carryover..."
            style={[styles.input, { minHeight: 72 }]}
          />

          <Text style={styles.fieldLabel}>Patient Response</Text>
          <View style={styles.respRow}>
            {(
              [
                { key: 'good', label: 'Good' },
                { key: 'moderate', label: 'Moderate' },
                { key: 'needs_support', label: 'Needs Support' },
              ] as const
            ).map((opt) => (
              <Pressable
                key={opt.key}
                onPress={() => setResponseLevel(opt.key)}
                style={[
                  styles.respChip,
                  responseLevel === opt.key && styles.respChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.respText,
                    responseLevel === opt.key && { color: COLORS.white },
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </Card>

        {/* Hardware / Media Attachment with Permission & Preview (Criterion 5) */}
        <Card style={{ gap: 10 }}>
          <Text style={styles.sectionTitle}>
            Speech Audio Sample Recording
          </Text>
          <Text style={styles.permHint}>
            Record patient speech trials (e.g. articulation syllables, fluency phrasing) to preserve audio evidence.
          </Text>

          <Pressable
            onPress={handleToggleRecordAudio}
            style={[
              styles.mediaBtn,
              isRecording && { backgroundColor: COLORS.dangerBg, borderColor: COLORS.danger },
            ]}
          >
            <Ionicons
              name={isRecording ? 'stop-circle' : 'mic-outline'}
              size={20}
              color={isRecording ? COLORS.danger : COLORS.primary}
            />
            <Text
              style={[
                styles.mediaBtnText,
                isRecording && { color: COLORS.danger },
              ]}
            >
              {isRecording ? 'Stop Recording' : 'Record Speech Trial'}
            </Text>
          </Pressable>

          {tempAudio ? (
            <View style={styles.previewCard}>
              <View style={styles.previewHeader}>
                <View style={styles.tempBadge}>
                  <Text style={styles.tempBadgeText}>AUDIO PREVIEW</Text>
                </View>
                <Pressable onPress={() => setTempAudio(null)}>
                  <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                </Pressable>
              </View>
              <Text style={styles.uriMeta}>{tempAudio.fileName}</Text>
              <Pressable
                onPress={handlePlayTempAudio}
                style={[styles.mediaBtn, { marginTop: 6 }]}
              >
                <Ionicons
                  name={isPlayingAudio ? 'pause' : 'play'}
                  size={18}
                  color={COLORS.primary}
                />
                <Text style={styles.mediaBtnText}>
                  {isPlayingAudio ? 'Pause Playback' : 'Play Sample'}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </Card>

        {/* Hardware / Media Attachment with Permission & Preview (Criterion 5) */}
        <Card style={{ gap: 10 }}>
          <Text style={styles.sectionTitle}>
            Clinical Evidence / Worksheet Photo
          </Text>
          <Text style={styles.permHint}>
            Permission is requested before opening Camera or Photo Library to
            attach speech worksheet snapshots or therapy setup photos.
          </Text>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable
              onPress={() => handlePickMedia('camera')}
              style={styles.mediaBtn}
            >
              <Ionicons name="camera-outline" size={20} color={COLORS.primary} />
              <Text style={styles.mediaBtnText}>Camera</Text>
            </Pressable>
            <Pressable
              onPress={() => handlePickMedia('gallery')}
              style={styles.mediaBtn}
            >
              <Ionicons name="images-outline" size={20} color={COLORS.primary} />
              <Text style={styles.mediaBtnText}>Photo Library</Text>
            </Pressable>
          </View>

          {permissionWarning ? (
            <View style={styles.permWarnBox}>
              <Ionicons name="warning-outline" size={18} color={COLORS.danger} />
              <View style={{ flex: 1 }}>
                <Text style={styles.permWarnText}>
                  {permissionWarning.message}
                </Text>
                {permissionWarning.revoked ? (
                  <Pressable
                    onPress={() => mediaService.openAppSettings()}
                    style={styles.settingsLink}
                  >
                    <Text style={styles.settingsLinkText}>
                      Open Device Settings →
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}

          {tempMedia ? (
            <View style={styles.previewCard}>
              <View style={styles.previewHeader}>
                <View style={styles.tempBadge}>
                  <Text style={styles.tempBadgeText}>
                    TEMPORARY PREVIEW (Not yet persisted)
                  </Text>
                </View>
                <Pressable onPress={() => setTempMedia(null)}>
                  <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                </Pressable>
              </View>
              <Image
                source={{ uri: tempMedia.tempUri }}
                style={styles.previewImage}
                resizeMode="cover"
              />
              <Text style={styles.uriMeta} numberOfLines={1}>
                Temp URI: {tempMedia.tempUri}
              </Text>
              <TextInput
                value={mediaCaption}
                onChangeText={setMediaCaption}
                placeholder="Optional caption (e.g. Articulation probe sheet)"
                style={styles.input}
              />
            </View>
          ) : null}
        </Card>

        <PrimaryButton
          label={
            tempMedia
              ? 'Save Session & Persist Attachment'
              : 'Save Therapy Session'
          }
          icon="checkmark-circle-outline"
          loading={submitting}
          onPress={handleSaveSession}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  headerSub: { fontSize: 12, color: COLORS.secondary, fontWeight: '600', marginTop: 3 },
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
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  goalRowActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  goalText: { flex: 1, fontSize: 12, color: COLORS.textPrimary },
  respRow: { flexDirection: 'row', gap: 8 },
  respChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  respChipActive: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  respText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  permHint: { fontSize: 11, color: COLORS.textSecondary },
  mediaBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  mediaBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  permWarnBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    padding: 10,
    borderRadius: RADIUS.md,
  },
  permWarnText: { fontSize: 12, color: COLORS.danger, fontWeight: '600' },
  settingsLink: { marginTop: 6 },
  settingsLinkText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
    textDecorationLine: 'underline',
  },
  previewCard: {
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.md,
    padding: 10,
    gap: 8,
    backgroundColor: COLORS.surfaceMuted,
  },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tempBadge: {
    backgroundColor: COLORS.warningBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  tempBadgeText: { fontSize: 10, fontWeight: '800', color: '#92400E' },
  previewImage: { width: '100%', height: 180, borderRadius: RADIUS.sm },
  uriMeta: { fontSize: 10, color: COLORS.textMuted },
});
