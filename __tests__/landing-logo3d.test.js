import { act, fireEvent, render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import Landing from '../app/(auth)/landing';
import { __setLanguageForTests } from '../src/i18n';
import { ThemeProvider } from '../src/theme/ThemeContext';

let mockWindow = null;

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow,
}));
jest.mock('react-native-reanimated', () => ({
  ...require('react-native-reanimated/mock'),
  useReducedMotion: () => true,
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => false }),
}));
jest.mock('../src/lib/onboarding', () => ({ markOnboarded: jest.fn(() => Promise.resolve()) }));

const phone = (width, height, fontScale = 1) => ({ width, height, scale: 3, fontScale });
const open = async (window) => {
  mockWindow = window;
  const r = await render(<ThemeProvider><Landing /></ThemeProvider>);
  await act(async () => {});
  return r;
};
const hidden = { includeHiddenElements: true };
const widthOf = (r, id) => StyleSheet.flatten(r.getByTestId(id, hidden).props.style).width;

afterEach(() => __setLanguageForTests('en'));

describe('the 3D tortoise on the welcome story', () => {
  test('gives a tall phone a larger welcome logo and a tortoise above the ladder', async () => {
    const r = await open(phone(390, 844));
    expect(widthOf(r, 'logo3d-lift')).toBe(80);
    expect(widthOf(r, 'logo3d-trust')).toBe(96);
  });

  test.each([
    ['a small phone', phone(375, 667)],
    ['very large text', phone(390, 844, 1.4)],
  ])('keeps the room for the words with %s', async (_what, window) => {
    const r = await open(window);
    expect(widthOf(r, 'logo3d-lift')).toBe(48);
    expect(r.queryByTestId('logo3d-trust', hidden)).toBeNull();
  });

  test.each([
    ['en', 360, 80],
    ['fr', 360, 48],
    ['ta', 360, 48],
    ['fr', 390, 80],
    ['ta', 390, 80],
  ])('leaves room for longer words: %s on a phone %i wide gets a logo of %i', async (lang, width, size) => {
    __setLanguageForTests(lang);
    const r = await open(phone(width, 800));
    expect(widthOf(r, 'logo3d-lift')).toBe(size);
  });

  test('keeps every step of the ladder on the page', async () => {
    const r = await open(phone(390, 844));
    await fireEvent(r.getByTestId('landing-pager'), 'momentumScrollEnd', { nativeEvent: { contentOffset: { y: 1600 } } });
    for (const step of ['Just Connected', 'Messaging', 'Phone Ready', 'Video Ready', 'Social Media', 'Ready to Meet', 'Fully Trusted']) {
      expect(r.getByText(step)).toBeOnTheScreen();
    }
  });
});
