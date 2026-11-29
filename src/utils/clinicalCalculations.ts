export function calculateClinicalRatingAverage(ratings: {
  planning: number;
  execution: number;
  documentation: number;
  rapport: number;
}): number {
  const sum = ratings.planning + ratings.execution + ratings.documentation + ratings.rapport;
  return Number((sum / 4).toFixed(1));
}

export function isTenSessionMilestone(sessionCount: number, target = 10): boolean {
  return sessionCount >= target;
}

export function calculateProgressPercentage(completed: number, target = 10): number {
  if (target <= 0) return 100;
  return Math.min(100, Math.round((completed / target) * 100));
}
