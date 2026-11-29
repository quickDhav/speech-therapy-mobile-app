export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

export function validateTherapyPlanGoal(target: string): ValidationResult {
  if (!target || target.trim().length < 5) {
    return {
      isValid: false,
      error: 'Goal target must be at least 5 characters long and measurable.',
    };
  }
  return { isValid: true };
}

export function validateProgressReport(summary: string, outcomes: string): ValidationResult {
  if (!summary || summary.trim().length < 10) {
    return {
      isValid: false,
      error: 'Summary must be at least 10 characters long.',
    };
  }
  if (!outcomes || outcomes.trim().length < 10) {
    return {
      isValid: false,
      error: 'Goal outcomes must be at least 10 characters long.',
    };
  }
  return { isValid: true };
}
