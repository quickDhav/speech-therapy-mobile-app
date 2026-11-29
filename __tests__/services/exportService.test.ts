jest.mock('expo-print', () => ({
  printToFileAsync: jest.fn().mockResolvedValue({ uri: 'file:///tmp/report.pdf' }),
}));
jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn().mockResolvedValue(true),
  shareAsync: jest.fn().mockResolvedValue(undefined),
}));

import { exportService } from '../../src/services/export';
import { ClinicalCase, ProgressReport } from '../../src/types/clinical';

describe('exportService', () => {
  const mockCase: ClinicalCase = {
    id: 'test-case-1',
    caseNumber: 'AYJ-2026-TEST',
    patientName: 'Test Patient',
    age: 7,
    gender: 'M',
    guardianName: 'Test Guardian',
    contactPhone: '+91 99999 99999',
    diagnosis: 'Articulation Disorder',
    severity: 'Moderate',
    allocatedAt: '2026-11-01T00:00:00Z',
    therapistId: 'th-1',
    therapistName: 'Priya Nair',
    supervisorId: 'sup-1',
    supervisorName: 'Dr. Menon',
    status: 'active_therapy',
    totalSessionsCompleted: 10,
    milestoneTarget: 10,
    sessions: [],
    progressReports: [],
    unreadFeedbackCount: 0,
  };

  const mockReport: ProgressReport = {
    id: 'rep-test-1',
    caseId: 'test-case-1',
    afterSessionCount: 10,
    summary: 'Patient demonstrated consistent phoneme mastery.',
    goalOutcomes: 'Accuracy improved from 20% to 85%.',
    recommendations: 'Continue carryover home drills.',
    submittedAt: '2026-11-28T00:00:00Z',
    evaluationStatus: 'evaluated',
    supervisorEvaluation: 'Excellent clinical progress.',
    clinicalRating: 4.8,
    outcomeDecision: 'improved',
    evaluatedBy: 'Dr. Menon',
  };

  it('renders clinical report html with patient details and rating breakdown', () => {
    const html = exportService.generateReportHtml(mockCase, mockReport);
    expect(html).toContain('Test Patient');
    expect(html).toContain('AYJ-2026-TEST');
    expect(html).toContain('Articulation Disorder');
    expect(html).toContain('4.8/5');
    expect(html).toContain('IMPROVED');
  });
});
