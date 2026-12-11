import {
  formatArgentineNumber,
  formatMoney,
  fromCents,
  maskArgentineInput,
  parseArgentineToCents,
  toCents,
} from '../src/utils/currency';

describe('currency utils', () => {
  describe('toCents / fromCents', () => {
    it('converts decimals to integer cents and back', () => {
      expect(toCents(1250.5)).toBe(125050);
      expect(toCents(0.1 + 0.2)).toBe(30);
      expect(fromCents(125050)).toBe(1250.5);
      expect(fromCents(0)).toBe(0);
    });
  });

  describe('formatArgentineNumber', () => {
    it('formats positive, zero, and negative cents with dot thousands and comma decimals', () => {
      expect(formatArgentineNumber(0)).toBe('0,00');
      expect(formatArgentineNumber(432050)).toBe('4.320,50');
      expect(formatArgentineNumber(123456789)).toBe('1.234.567,89');
      expect(formatArgentineNumber(-15075)).toBe('-150,75');
    });
  });

  describe('parseArgentineToCents', () => {
    it('parses formatted Argentine strings into integer cents', () => {
      expect(parseArgentineToCents('4.320,50')).toBe(432050);
      expect(parseArgentineToCents('1.000.000,00')).toBe(100000000);
      expect(parseArgentineToCents('250')).toBe(25000);
      expect(parseArgentineToCents('')).toBe(0);
      expect(parseArgentineToCents('abc')).toBe(0);
    });
  });

  describe('maskArgentineInput', () => {
    it('applies thousands separator and limits decimal precision to 2 digits', () => {
      expect(maskArgentineInput('4320,50')).toBe('4.320,50');
      expect(maskArgentineInput('4320,5678')).toBe('4.320,56');
      expect(maskArgentineInput('00045')).toBe('45');
      expect(maskArgentineInput('12,3,4')).toBe('12,34');
      expect(maskArgentineInput('abc$1234,5')).toBe('1.234,5');
      expect(maskArgentineInput('')).toBe('0');
    });
  });

  describe('formatMoney', () => {
    it('prefixes ARS and USD correctly', () => {
      expect(formatMoney(125050, 'ARS')).toBe('$ 1.250,50');
      expect(formatMoney(125050)).toBe('$ 1.250,50');
      expect(formatMoney(50000, 'USD')).toBe('US$ 500,00');
    });
  });
});
