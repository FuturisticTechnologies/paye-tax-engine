import { BasisLabelPipe } from './basis-label.pipe';

describe('BasisLabelPipe', () => {
  const pipe = new BasisLabelPipe();

  it('labels non cumulative codes as W1/M1', () => {
    expect(pipe.transform('non_cumulative')).toBe('W1/M1');
  });

  it('defaults everything else to Cumulative', () => {
    expect(pipe.transform('cumulative')).toBe('Cumulative');
    expect(pipe.transform(null)).toBe('Cumulative');
  });
});
