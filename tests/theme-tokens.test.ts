import { readFileSync } from 'fs';
import { join } from 'path';
import palette from '../src/theme/palette.json';

type Mode = keyof typeof palette;
type Token = keyof (typeof palette)['light'];

const css = readFileSync(join(__dirname, '../global.css'), 'utf8');

// Values of the Figma `Color` collection, page `Fundamentos`
const FIGMA: Record<Mode, Partial<Record<Token, string>>> = {
  light: {
    canvas: '#fbf8f8',
    surface: '#ffffff',
    raised: '#f5f1f1',
    line: '#ebe5e5',
    ink: '#141112',
    icon: '#4f4748',
    brand: '#d7263d',
    'brand-subtle': '#fff1f2',
    'on-brand': '#ffffff',
    income: '#0e9f6e',
    'income-subtle': '#d7f7e8',
    expense: '#e1572a',
    'expense-subtle': '#ffe6dc',
    savings: '#c48f00',
    'savings-subtle': '#fff3c9',
    usd: '#2f6fdb',
    'usd-subtle': '#dcebff',
  },
  dark: {
    canvas: '#0b0909',
    surface: '#141112',
    raised: '#1a1718',
    line: '#221f20',
    ink: '#f5f1f1',
    icon: '#bdb3b4',
    brand: '#ff5c70',
    'brand-subtle': '#3a0d15',
    'on-brand': '#ffffff',
    income: '#3dd9a0',
    'income-subtle': '#0b2e22',
    expense: '#ff8a5c',
    'expense-subtle': '#3a1a0e',
    savings: '#ffcb3d',
    'savings-subtle': '#332608',
    usd: '#6aaeff',
    'usd-subtle': '#0d2240',
  },
};

const NEUTRAL: Token[] = ['canvas', 'surface', 'raised'];
const TEXT_PAIRS: Array<[Token, Token[]]> = [
  ['ink', [...NEUTRAL, 'savings-subtle']],
  ['ink-secondary', [...NEUTRAL, 'savings-subtle']],
  ['ink-tertiary', NEUTRAL],
  ['brand-text', [...NEUTRAL, 'brand-subtle']],
  ['income-text', [...NEUTRAL, 'income-subtle']],
  ['expense-text', [...NEUTRAL, 'expense-subtle']],
  ['savings-text', [...NEUTRAL, 'savings-subtle']],
  ['usd-text', [...NEUTRAL, 'usd-subtle']],
  ['on-brand', ['brand-fill']],
];

const channels = (hex: string) =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));

const luminance = (hex: string) => {
  const [r, g, b] = channels(hex)
    .map((channel) => channel / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string) => {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
};

const cssBlock = (selector: string) => {
  const start = css.indexOf(`${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  const body = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries(
    [...body.matchAll(/--color-([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]),
  );
};

describe('theme tokens (S1.1, S1.2)', () => {
  it('exposes the same token names in both modes', () => {
    expect(Object.keys(palette.dark).sort()).toEqual(Object.keys(palette.light).sort());
  });

  it.each(['light', 'dark'] as const)('matches the Figma values in %s mode', (mode) => {
    expect(palette[mode]).toMatchObject(FIGMA[mode]);
  });

  it.each([
    ['light', ':root'],
    ['dark', '.dark:root'],
  ] as const)('declares every %s token in global.css', (mode, selector) => {
    const expected = Object.fromEntries(
      Object.entries(palette[mode]).map(([name, hex]) => [name, channels(hex).join(' ')]),
    );
    expect(cssBlock(selector)).toEqual(expected);
  });

  it.each(['light', 'dark'] as const)('keeps text readable in %s mode', (mode) => {
    const failures = TEXT_PAIRS.flatMap(([text, backgrounds]) =>
      backgrounds
        .map((bg) => ({
          pair: `${text} on ${bg}`,
          ratio: contrast(palette[mode][text], palette[mode][bg]),
        }))
        .filter(({ ratio }) => ratio < 4.5),
    );
    expect(failures).toEqual([]);
  });
});
