// Avatar initials skip punctuation and the bracketed relationship note.
// A family member saved as "Sarah (daughter)" showed "S(" in the round
// avatar (UI/UX audit 2026-11-17). The note in brackets says who the person
// is to you; it is not part of their name, so it adds no initial.
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '../src/theme/ThemeContext';
import Avatar from '../src/components/ui/Avatar';

const initialsShown = async (name) => {
  const tree = (await render(
    <ThemeProvider>
      <Avatar name={name} />
    </ThemeProvider>
  )).toJSON();
  const kids = tree.children?.[0]?.children;
  return Array.isArray(kids) ? kids.join('') : (kids ?? '');
};

test('a bracketed relationship note adds no initial', async () => {
  expect(await initialsShown('Sarah (daughter)')).toBe('S');
  expect(await initialsShown('Raj Kumar (son)')).toBe('RK');
});

test('leading punctuation on a word is skipped', async () => {
  expect(await initialsShown('"Bob" Smith')).toBe('BS');
  expect(await initialsShown('- Jane')).toBe('J');
});

test('ordinary names keep their initials', async () => {
  expect(await initialsShown('Jane Doe')).toBe('JD');
  expect(await initialsShown('Mary Anne Smith')).toBe('MA');
});

test('a photo that fails to load falls back to initials', async () => {
  const view = await render(
    <ThemeProvider>
      <Avatar name="Tom Walker" uri="https://example.invalid/tom.jpg" />
    </ThemeProvider>
  );
  expect(view.queryByText('TW', { includeHiddenElements: true })).toBeNull();
  await fireEvent(view.getByTestId('avatar-photo'), 'error', { nativeEvent: { error: 'not found' } });
  expect(view.getByText('TW', { includeHiddenElements: true })).toBeTruthy();
});

test('a Tamil initial keeps its vowel sign', async () => {
  expect(await initialsShown('மீனா')).toBe('மீ');
});
