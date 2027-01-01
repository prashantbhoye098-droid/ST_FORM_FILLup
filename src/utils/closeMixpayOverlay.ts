// AmPay/MixPay Checkout.js sometimes keeps its receipt popup open even after
// MixPayCheckout.close() is called (payment already succeeded behind it).
// Force-close: call the official close(), then remove any leftover AmPay
// overlay/iframe DOM, retrying a few times in case it re-renders.
export function forceCloseMixpayOverlay(): void {
  const attempt = () => {
    try {
      (window as unknown as { MixPayCheckout?: { close?: () => void } })
        .MixPayCheckout?.close?.();
    } catch {
      // ignore
    }
    try {
      const selectors = [
        'iframe[src*="ampay"]',
        'iframe[src*="mixpay"]',
        '[id*="mixpay" i]',
        '[class*="mixpay" i]',
        '[id*="ampay" i]',
        '[class*="ampay" i]'
      ];
      const root = document.getElementById('root');
      document.querySelectorAll(selectors.join(',')).forEach((el) => {
        if (root && root.contains(el)) return; // never touch our own app DOM
        let node: Element | null = el;
        // Walk up to the top-level overlay container appended to <body>
        while (node && node.parentElement && node.parentElement !== document.body) {
          node = node.parentElement;
        }
        (node || el).remove();
      });
      document.body.style.removeProperty('overflow');
      document.documentElement.style.removeProperty('overflow');
    } catch {
      // ignore
    }
  };
  attempt();
  [300, 1000, 2500].forEach((ms) => window.setTimeout(attempt, ms));
}
