// Shared by the create-account tests. The form has two steps since
// 2026-11-15: details, then password and consent.
import { fireEvent } from '@testing-library/react-native';

/** Press Continue on step 1. Lands on the password step when the details are valid. */
export async function pressContinue(r) {
  await fireEvent.press(r.getByRole('button', { name: 'Continue' }));
}

/** Fill step 1 with valid answers and continue, so the password step is on screen. */
export async function openPasswordStep(r) {
  await fireEvent.changeText(r.getByLabelText('Username'), 'sarah_lee');
  await fireEvent.changeText(r.getByLabelText('Email'), 'sarah@example.com');
  await fireEvent.changeText(r.getByLabelText('Date of birth'), 'May 14, 1953');
  await pressContinue(r);
}
