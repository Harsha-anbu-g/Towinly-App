// Pages reached from a link have nothing behind them, so Back goes home instead of nowhere.
export const goBackOrHome = (router) => (router.canGoBack() ? router.back() : router.replace('/'));
