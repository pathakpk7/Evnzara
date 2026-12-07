export interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureEvent {
  error?: {
    description?: string;
    reason?: string;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: 'payment.failed', cb: (response: RazorpayFailureEvent) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

export async function loadRazorpayScript(): Promise<void> {
  if (typeof window === 'undefined') {
    throw new Error('Razorpay checkout requires a browser environment');
  }
  if (window.Razorpay) return;

  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Razorpay SDK')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Razorpay Checkout script'));
    document.body.appendChild(script);
  });

  if (!window.Razorpay) {
    throw new Error('Razorpay Checkout SDK unavailable');
  }
}

export async function openRazorpayCheckout(params: {
  keyId?: string | null;
  orderId: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill?: { name?: string; email?: string; contact?: string };
}): Promise<RazorpaySuccessResponse> {
  const key = params.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '';
  if (!key) {
    throw new Error('Razorpay public key (NEXT_PUBLIC_RAZORPAY_KEY_ID) is missing');
  }

  await loadRazorpayScript();

  return new Promise<RazorpaySuccessResponse>((resolve, reject) => {
    let settled = false;
    const finishError = (msg: string) => {
      if (settled) return;
      settled = true;
      reject(new Error(msg));
    };

    const RazorpayCtor = window.Razorpay!;
    const instance = new RazorpayCtor({
      key,
      amount: params.amount,
      currency: params.currency,
      name: params.name,
      description: params.description,
      order_id: params.orderId,
      prefill: params.prefill,
      theme: { color: '#165788' },
      handler: (response: RazorpaySuccessResponse) => {
        if (settled) return;
        settled = true;
        resolve(response);
      },
      modal: {
        ondismiss: () => finishError('Payment cancelled by user.'),
      },
    });

    instance.on('payment.failed', (resp: RazorpayFailureEvent) => {
      finishError(resp?.error?.description || 'Razorpay payment failed. Please try again.');
    });

    instance.open();
  });
}
