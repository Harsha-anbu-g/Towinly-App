import { setLanguage } from '../src/i18n';
import { profileWords } from '../src/lib/trustProfileWords';

afterEach(() => setLanguage('en'));

test('the profile checklist the server writes in English is shown in the reader\'s language', () => {
  setLanguage('fr');
  expect(profileWords('Profile photo')).toBe('Photo de profil');
  expect(profileWords('Something new')).toBe('Something new');
});
