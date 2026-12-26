// On the web build accessibilityState never reaches the page for "checked" and
// "expanded", so a screen reader hears nothing. aria-* works on both.
import fs from 'fs';
import path from 'path';

const files = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return files(full);
    return entry.name.endsWith('.jsx') ? [full] : [];
  });

test('open and ticked are always said with aria-expanded and aria-checked', () => {
  const root = path.join(__dirname, '..');
  const sources = [...files(path.join(root, 'app')), ...files(path.join(root, 'src'))];
  const silent = sources.filter((file) =>
    /accessibilityState=\{\{[^}]*\b(checked|expanded)\b/.test(fs.readFileSync(file, 'utf8'))
  );

  expect(sources.length).toBeGreaterThan(50);
  expect(silent.map((file) => path.relative(root, file))).toEqual([]);
});
