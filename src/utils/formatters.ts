export function formatClinicalDate(isoString: string): string {
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return isoString;
  }
}

export function formatDuration(durationMinutes: number): string {
  return `${durationMinutes} mins`;
}

export function formatCaseId(caseNumber: string): string {
  return caseNumber.trim().toUpperCase();
}
