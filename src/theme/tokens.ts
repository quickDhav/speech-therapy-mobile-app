export const COLORS = {
  primary: '#0F4C5C',
  primaryDark: '#093440',
  primaryLight: '#E6F2F4',
  secondary: '#1B7F79',
  secondaryLight: '#E4F5F3',
  background: '#F4F7F9',
  surface: '#FFFFFF',
  surfaceMuted: '#F8FAFC',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  success: '#059669',
  successBg: '#D1FAE5',
  warning: '#D97706',
  warningBg: '#FEF3C7',
  danger: '#DC2626',
  dangerBg: '#FEE2E2',
  info: '#0284C7',
  infoBg: '#E0F2FE',
  white: '#FFFFFF',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
};

export const SHADOWS = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  elevated: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
};

export const CASE_STATUS_META: Record<
  string,
  { label: string; color: string; bg: string }
> = {
  allocated: { label: 'Allocated', color: COLORS.info, bg: COLORS.infoBg },
  plan_pending_review: {
    label: 'Plan Review',
    color: COLORS.warning,
    bg: COLORS.warningBg,
  },
  active_therapy: {
    label: 'Active Therapy',
    color: COLORS.secondary,
    bg: COLORS.secondaryLight,
  },
  report_pending_eval: {
    label: 'Report Eval Due',
    color: COLORS.warning,
    bg: COLORS.warningBg,
  },
  improved: { label: 'Improved', color: COLORS.success, bg: COLORS.successBg },
  discontinued: {
    label: 'Discontinued',
    color: COLORS.danger,
    bg: COLORS.dangerBg,
  },
};
