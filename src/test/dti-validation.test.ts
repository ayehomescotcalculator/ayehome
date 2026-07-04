import { describe, it, expect } from 'vitest';
import { calculateDTI, calcLenderConfidence } from '@/components/BrokerRealityCheck';

describe('DTI Calculation', () => {
  it('Test A: income £2500, mortgage £700, commitments £200 → DTI 36%', () => {
    const dti = calculateDTI(700, 200, 2500);
    expect(dti).toBeCloseTo(36, 0);
  });

  it('Test B: income £3000, mortgage £1200, commitments £400 → DTI 53% (Likely Rejected)', () => {
    const dti = calculateDTI(1200, 400, 3000);
    expect(dti).toBeCloseTo(53.3, 0);
    expect(dti).toBeGreaterThan(50);
  });

  it('Very safe: income £3000, mortgage £600, no commitments → DTI 20%', () => {
    const dti = calculateDTI(600, 0, 3000);
    expect(dti).toBeCloseTo(20, 0);
    expect(dti).toBeLessThan(30);
  });

  it('Comfortable: income £3000, mortgage £900, commitments £300 → DTI 40%', () => {
    const dti = calculateDTI(900, 300, 3000);
    expect(dti).toBeCloseTo(40, 0);
  });

  it('Stretch: income £2780, mortgage £920, commitments £350 → DTI ~45.7%', () => {
    const dti = calculateDTI(920, 350, 2780);
    expect(dti).toBeGreaterThan(45);
    expect(dti).toBeLessThan(46);
  });

  it('Zero income returns 0', () => {
    expect(calculateDTI(500, 200, 0)).toBe(0);
  });
});

describe('Lender Confidence Score', () => {
  it('Strong profile: low DTI, low LTV, big deposit, healthy buffer', () => {
    const score = calcLenderConfidence(25, 75, 25, 15000);
    expect(score).toBeGreaterThanOrEqual(75);
  });

  it('Weak profile: high DTI, high LTV, tiny deposit, no buffer', () => {
    const score = calcLenderConfidence(48, 95, 5, -500);
    expect(score).toBeLessThan(25);
  });

  it('Fair profile: moderate DTI, 90% LTV, 10% deposit, £5k buffer', () => {
    const score = calcLenderConfidence(35, 90, 10, 5000);
    expect(score).toBeGreaterThanOrEqual(40);
    expect(score).toBeLessThanOrEqual(75);
  });

  it('Rejected profile: DTI > 50 scores 0 on DTI component', () => {
    const score = calcLenderConfidence(55, 95, 5, -2000);
    expect(score).toBeLessThan(15);
  });
});
