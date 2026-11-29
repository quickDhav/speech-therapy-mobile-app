import { validateProgressReport, validateTherapyPlanGoal } from '../../src/utils/validators';

describe('validators', () => {
  it('validates therapy plan goal targets', () => {
    expect(validateTherapyPlanGoal('').isValid).toBe(false);
    expect(validateTherapyPlanGoal('abc').isValid).toBe(false);
    expect(validateTherapyPlanGoal('Produce /s/ in CV words with 80% accuracy').isValid).toBe(true);
  });

  it('validates progress report input lengths', () => {
    expect(validateProgressReport('short', 'short').isValid).toBe(false);
    expect(
      validateProgressReport(
        'Patient completed 10 structured speech sessions.',
        'Target phonemes achieved 85% accuracy in structured conversation.'
      ).isValid
    ).toBe(true);
  });
});
