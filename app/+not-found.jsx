import { Redirect } from 'expo-router';

// A link that leads nowhere opens the app where it normally starts (website parity).
export default function NotFound() {
  return <Redirect href="/" />;
}
