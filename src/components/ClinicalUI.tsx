import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CASE_STATUS_META, COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { CaseStatus } from '../types/clinical';

export const StatusBadge: React.FC<{ status: CaseStatus }> = ({ status }) => {
  const meta = CASE_STATUS_META[status] ?? {
    label: status,
    color: COLORS.textSecondary,
    bg: COLORS.surfaceMuted,
  };
  return (
    <View style={[styles.badge, { backgroundColor: meta.bg }]}>
      <Text style={[styles.badgeText, { color: meta.color }]}>{meta.label}</Text>
    </View>
  );
};

export const Card: React.FC<{
  children: React.ReactNode;
  style?: ViewStyle;
}> = ({ children, style }) => (
  <View style={[styles.card, style]}>{children}</View>
);

export const PrimaryButton: React.FC<{
  label: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  variant?: 'primary' | 'secondary' | 'danger' | 'outline';
  disabled?: boolean;
  loading?: boolean;
}> = ({
  label,
  onPress,
  icon,
  variant = 'primary',
  disabled = false,
  loading = false,
}) => {
  const bg =
    variant === 'primary'
      ? COLORS.primary
      : variant === 'secondary'
      ? COLORS.secondary
      : variant === 'danger'
      ? COLORS.danger
      : COLORS.white;

  const textColor = variant === 'outline' ? COLORS.primary : COLORS.white;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bg,
          borderColor: variant === 'outline' ? COLORS.primary : 'transparent',
          borderWidth: variant === 'outline' ? 1.5 : 0,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <>
          {icon ? (
            <Ionicons
              name={icon}
              size={18}
              color={textColor}
              style={{ marginRight: 6 }}
            />
          ) : null}
          <Text style={[styles.buttonText, { color: textColor }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
};

export const ClinicalCycleStepper: React.FC<{
  status: CaseStatus;
  sessionsCount: number;
  milestoneTarget: number;
}> = ({ status, sessionsCount, milestoneTarget }) => {
  const steps = [
    { key: 'alloc', label: 'Allocated', done: true },
    {
      key: 'plan',
      label: 'Plan',
      done:
        status === 'active_therapy' ||
        status === 'report_pending_eval' ||
        status === 'improved' ||
        status === 'discontinued',
    },
    {
      key: 'sessions',
      label: `${sessionsCount}/${milestoneTarget} Sess.`,
      done: sessionsCount >= milestoneTarget,
    },
    {
      key: 'eval',
      label: 'Rated',
      done: status === 'improved' || status === 'discontinued',
    },
  ];

  return (
    <View style={styles.stepperRow}>
      {steps.map((step, index) => (
        <React.Fragment key={step.key}>
          <View style={styles.stepItem}>
            <View
              style={[
                styles.stepCircle,
                {
                  backgroundColor: step.done ? COLORS.secondary : COLORS.surfaceMuted,
                  borderColor: step.done ? COLORS.secondary : COLORS.borderStrong,
                },
              ]}
            >
              {step.done ? (
                <Ionicons name="checkmark" size={12} color={COLORS.white} />
              ) : (
                <Text style={styles.stepIndex}>{index + 1}</Text>
              )}
            </View>
            <Text
              style={[
                styles.stepLabel,
                { color: step.done ? COLORS.textPrimary : COLORS.textMuted },
              ]}
            >
              {step.label}
            </Text>
          </View>
          {index < steps.length - 1 && (
            <View
              style={[
                styles.stepLine,
                {
                  backgroundColor: step.done ? COLORS.secondary : COLORS.border,
                },
              ]}
            />
          )}
        </React.Fragment>
      ))}
    </View>
  );
};

export const ErrorBanner: React.FC<{
  message: string;
  onRetry: () => void;
}> = ({ message, onRetry }) => (
  <View style={styles.errorBanner}>
    <Ionicons name="cloud-offline-outline" size={20} color={COLORS.danger} />
    <Text style={styles.errorText}>{message}</Text>
    <Pressable onPress={onRetry} style={styles.retryPill}>
      <Text style={styles.retryPillText}>Retry</Text>
    </Pressable>
  </View>
);

export const StarRatingRow: React.FC<{
  label: string;
  value: number;
  onChange?: (val: number) => void;
}> = ({ label, value, onChange }) => (
  <View style={styles.ratingRow}>
    <Text style={styles.ratingLabel}>{label}</Text>
    <View style={styles.starsWrap}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Pressable
          key={star}
          disabled={!onChange}
          onPress={() => onChange?.(star)}
          hitSlop={6}
          style={{ paddingHorizontal: 2 }}
        >
          <Ionicons
            name={star <= value ? 'star' : 'star-outline'}
            size={20}
            color={star <= value ? '#F59E0B' : COLORS.borderStrong}
          />
        </Pressable>
      ))}
      <Text style={styles.ratingNum}>{value}/5</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: RADIUS.md,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
  },
  stepItem: {
    alignItems: 'center',
    width: 62,
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stepIndex: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  stepLabel: {
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },
  stepLine: {
    flex: 1,
    height: 2,
    marginBottom: 16,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dangerBg,
    borderColor: '#FCA5A5',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: 10,
    marginBottom: SPACING.md,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.danger,
    fontWeight: '600',
  },
  retryPill: {
    backgroundColor: COLORS.danger,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  retryPillText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  ratingLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
    flex: 1,
  },
  starsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingNum: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginLeft: 6,
    width: 28,
    textAlign: 'right',
  },
});
