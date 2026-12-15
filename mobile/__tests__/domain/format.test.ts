import {
  dayMonth,
  formatInt,
  formatNumber,
  shortDate,
} from '../../src/domain/format';

describe('formatNumber', () => {
  it('usa vírgula e no máximo uma casa decimal', () => {
    expect(formatNumber(81.2)).toBe('81,2');
    expect(formatNumber(82)).toBe('82');
    expect(formatNumber(80.46)).toBe('80,5');
    expect(formatNumber(79.99)).toBe('80');
  });
});

describe('shortDate', () => {
  it('mostra dia e mês', () => {
    expect(shortDate('2026-11-01')).toBe('01/11');
    expect(shortDate('2026-02-28')).toBe('28/02');
  });
});

describe('formatInt', () => {
  it('arredonda e separa milhares com ponto', () => {
    expect(formatInt(1240)).toBe('1.240');
    expect(formatInt(2000)).toBe('2.000');
    expect(formatInt(999.6)).toBe('1.000');
    expect(formatInt(85)).toBe('85');
    expect(formatInt(1234567)).toBe('1.234.567');
  });
});

describe('dayMonth', () => {
  it('escreve o dia e o mês abreviado', () => {
    expect(dayMonth('2027-03-09')).toBe('9 mar');
    expect(dayMonth('2026-12-14')).toBe('14 dez');
  });
});
