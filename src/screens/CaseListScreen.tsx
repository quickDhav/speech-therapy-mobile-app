import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ErrorBanner, PrimaryButton, StatusBadge } from '../components/ClinicalUI';
import { useClinical } from '../context/ClinicalContext';
import { RootStackParamList } from '../navigation/types';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { CaseStatus, ClinicalCase } from '../types/clinical';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const FILTERS: Array<{ key: 'all' | CaseStatus; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'allocated', label: 'Allocated' },
  { key: 'plan_pending_review', label: 'Plan Review' },
  { key: 'active_therapy', label: 'Active' },
  { key: 'report_pending_eval', label: 'Eval Due' },
  { key: 'improved', label: 'Improved' },
];

export const CaseListScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const { cases, isLoading, fetchError, refreshCases, role, allocateCase } =
    useClinical();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CaseStatus>('all');
  const [showAllocateModal, setShowAllocateModal] = useState(false);

  // Allocation form state
  const [patientName, setPatientName] = useState('');
  const [age, setAge] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [severity, setSeverity] = useState<'Mild' | 'Moderate' | 'Severe'>('Moderate');

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cases.filter((c) => {
      const matchesFilter = statusFilter === 'all' || c.status === statusFilter;
      const matchesQuery =
        !q ||
        c.patientName.toLowerCase().includes(q) ||
        c.caseNumber.toLowerCase().includes(q) ||
        c.diagnosis.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [cases, search, statusFilter]);

  const handleAllocate = async () => {
    if (!patientName.trim() || !diagnosis.trim()) return;
    const created = await allocateCase({
      patientName,
      age: parseInt(age, 10) || 6,
      gender: 'M',
      guardianName: guardianName || 'Parent/Guardian',
      contactPhone: contactPhone || '+91 98000 00000',
      diagnosis,
      severity,
    });
    setShowAllocateModal(false);
    setPatientName('');
    setAge('');
    setGuardianName('');
    setContactPhone('');
    setDiagnosis('');
    navigation.navigate('CaseDetail', { caseId: created.id });
  };

  const renderCaseItem = ({ item }: { item: ClinicalCase }) => {
    const progressPct = Math.min(
      100,
      Math.round((item.totalSessionsCompleted / item.milestoneTarget) * 100)
    );
    return (
      <Pressable
        onPress={() => navigation.navigate('CaseDetail', { caseId: item.id })}
        style={({ pressed }) => [styles.caseCard, pressed && { opacity: 0.9 }]}
      >
        <View style={styles.caseTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.caseNumber}>{item.caseNumber}</Text>
            <Text style={styles.patientName}>
              {item.patientName}, {item.age} yrs ({item.gender})
            </Text>
          </View>
          <StatusBadge status={item.status} />
        </View>

        <Text style={styles.diagnosis}>{item.diagnosis}</Text>

        <View style={styles.progressWrap}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>
              Sessions: {item.totalSessionsCompleted}/{item.milestoneTarget}
            </Text>
            <Text style={styles.severityText}>{item.severity}</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
          </View>
        </View>

        <View style={styles.caseFooter}>
          <Text style={styles.footerText}>
            Therapist: {item.therapistName}
          </Text>
          {item.unreadFeedbackCount > 0 ? (
            <View style={styles.unreadPill}>
              <Ionicons name="chatbubble" size={11} color={COLORS.primary} />
              <Text style={styles.unreadText}>
                {item.unreadFeedbackCount} new
              </Text>
            </View>
          ) : null}
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.title}>Clinical Cases</Text>
          <Text style={styles.subtitle}>
            {filteredCases.length} of {cases.length} allocated cases
          </Text>
        </View>
        {role === 'supervisor' ? (
          <Pressable
            onPress={() => setShowAllocateModal(true)}
            style={styles.addBtn}
          >
            <Ionicons name="add" size={20} color={COLORS.white} />
            <Text style={styles.addBtnText}>Allocate</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={COLORS.textMuted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search patient, case ID, or diagnosis..."
          placeholderTextColor={COLORS.textMuted}
          style={styles.searchInput}
        />
        {search.length > 0 ? (
          <Pressable onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.filterRow}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={FILTERS}
          keyExtractor={(f) => f.key}
          contentContainerStyle={{ paddingHorizontal: SPACING.lg, gap: 8 }}
          renderItem={({ item }) => {
            const active = statusFilter === item.key;
            return (
              <Pressable
                onPress={() => setStatusFilter(item.key)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.filterTextActive,
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          }}
        />
      </View>

      <View style={{ flex: 1, paddingHorizontal: SPACING.lg }}>
        {fetchError ? (
          <ErrorBanner message={fetchError} onRetry={refreshCases} />
        ) : null}

        {isLoading && cases.length === 0 ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.centerText}>Loading clinical caseload...</Text>
          </View>
        ) : (
          <FlatList
            data={filteredCases}
            keyExtractor={(item) => item.id}
            renderItem={renderCaseItem}
            contentContainerStyle={{ paddingBottom: 24, gap: 12 }}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isLoading}
                onRefresh={refreshCases}
                tintColor={COLORS.primary}
              />
            }
            ListEmptyComponent={
              <View style={styles.centerState}>
                <Ionicons
                  name="folder-open-outline"
                  size={40}
                  color={COLORS.textMuted}
                />
                <Text style={styles.centerText}>
                  No matching clinical cases found.
                </Text>
              </View>
            }
          />
        )}
      </View>

      {/* Allocate Case Modal */}
      <Modal
        visible={showAllocateModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowAllocateModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Allocate New SLT Case</Text>
              <Pressable onPress={() => setShowAllocateModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </Pressable>
            </View>
            <TextInput
              value={patientName}
              onChangeText={setPatientName}
              placeholder="Patient Full Name *"
              style={styles.input}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TextInput
                value={age}
                onChangeText={setAge}
                placeholder="Age (yrs)"
                keyboardType="numeric"
                style={[styles.input, { flex: 1 }]}
              />
              <TextInput
                value={guardianName}
                onChangeText={setGuardianName}
                placeholder="Guardian Name"
                style={[styles.input, { flex: 2 }]}
              />
            </View>
            <TextInput
              value={contactPhone}
              onChangeText={setContactPhone}
              placeholder="Contact Phone"
              keyboardType="phone-pad"
              style={styles.input}
            />
            <TextInput
              value={diagnosis}
              onChangeText={setDiagnosis}
              placeholder="Provisional Speech-Language Diagnosis *"
              style={styles.input}
            />
            <View style={styles.sevRow}>
              {(['Mild', 'Moderate', 'Severe'] as const).map((s) => (
                <Pressable
                  key={s}
                  onPress={() => setSeverity(s)}
                  style={[
                    styles.sevChip,
                    severity === s && styles.sevChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.sevChipText,
                      severity === s && { color: COLORS.white },
                    ]}
                  >
                    {s}
                  </Text>
                </Pressable>
              ))}
            </View>
            <PrimaryButton
              label="Allocate to Student Therapist"
              icon="checkmark-circle-outline"
              onPress={handleAllocate}
              disabled={!patientName.trim() || !diagnosis.trim()}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  subtitle: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    gap: 4,
  },
  addBtnText: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    marginHorizontal: SPACING.lg,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 44,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  filterRow: { marginVertical: SPACING.md },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  filterTextActive: { color: COLORS.white },
  caseCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  caseTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  caseNumber: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: 0.4,
  },
  patientName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  diagnosis: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 6,
    fontWeight: '500',
  },
  progressWrap: { marginTop: 12 },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  progressLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  severityText: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  progressTrack: {
    height: 7,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.pill,
  },
  caseFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  footerText: { fontSize: 12, color: COLORS.textSecondary },
  unreadPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  unreadText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  centerState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 10,
  },
  centerText: { fontSize: 14, color: COLORS.textSecondary },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.xl,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.surfaceMuted,
  },
  sevRow: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  sevChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  sevChipActive: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  sevChipText: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary },
});
