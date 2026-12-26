import { goBackOrHome } from '../src/lib/goBack';

test('goes back when there is a page behind, and home when there is none', () => {
  const router = { canGoBack: () => true, back: jest.fn(), replace: jest.fn() };
  goBackOrHome(router);
  expect(router.back).toHaveBeenCalled();
  expect(router.replace).not.toHaveBeenCalled();

  goBackOrHome({ ...router, canGoBack: () => false });
  expect(router.replace).toHaveBeenCalledWith('/');
});
