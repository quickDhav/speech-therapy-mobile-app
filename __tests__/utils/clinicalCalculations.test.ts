import {
  calculateClinicalRatingAverage,
  calculateProgressPercentage,
  isTenSessionMilestone,
} from '../../src/utils/clinicalCalculations';

describe('clinicalCalculations', () => {
  it('correctly calculates clinical rating average across 4 domains', () => {
    const ratings = {
      planning: 5,
      execution: 4,
      documentation: 5,
      rapport: 4,
    };
    expect(calculateClinicalRatingAverage(ratings)).toBe(4.5);
  });

  it('evaluates 10-session milestone correctly', () => {
    expect(isTenSessionMilestone(9, 10)).toBe(false);
    expect(isTenSessionMilestone(10, 10)).toBe(true);
    expect(isTenSessionMilestone(12, 10)).toBe(true);
  });

  it('computes completion percentage accurately and caps at 100', () => {
    expect(calculateProgressPercentage(3, 10)).toBe(30);
    expect(calculateProgressPercentage(7, 10)).toBe(70);
    expect(calculateProgressPercentage(14, 10)).toBe(100);
  });
});
