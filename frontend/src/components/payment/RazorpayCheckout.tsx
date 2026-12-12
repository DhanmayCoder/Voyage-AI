'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { CreditCard, ShieldCheck, Loader2, Lock, AlertCircle, RefreshCw, CheckCircle2 } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { formatCurrency } from '@/lib/utils';
import api from '@/lib/api';
import toast from 'react-hot-toast';

interface RazorpayCheckoutProps {
  bookingId: string;
  orderId: string;
  keyId?: string;
  amount: number; // Amount in INR (rupees)
  amountPaise?: number; // Exact amount in paise from backend order
  currency?: string;
  isMock?: boolean;
  onSuccess: () => void;
  onError?: () => void;
}

/** Fallback sandbox key if neither prop nor env is provided */
const DEFAULT_TEST_KEY = 'rzp_test_TBQ4Z4pg5qbTxv';

/** Load the Razorpay checkout.js script once and resolve when ready */
function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve(false);
      return;
    }

    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const scriptId = 'razorpay-checkout-script';
    const existingScript = document.getElementById(scriptId) as HTMLScriptElement | null;

    if (existingScript) {
      if (window.Razorpay) {
        resolve(true);
      } else {
        const onLoad = () => resolve(true);
        const onError = () => resolve(false);
        existingScript.addEventListener('load', onLoad, { once: true });
        existingScript.addEventListener('error', onError, { once: true });
      }
      return;
    }

    const script = document.createElement('script');
    script.id = scriptId;
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function RazorpayCheckout({
  bookingId,
  orderId,
  keyId,
  amount,
  amountPaise,
  currency = 'INR',
  isMock = false,
  onSuccess,
  onError,
}: RazorpayCheckoutProps) {
  const { user } = useAuthStore();
  const [isScriptLoaded, setIsScriptLoaded] = useState(false);
  const [scriptLoadFailed, setScriptLoadFailed] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const initScript = useCallback(() => {
    setScriptLoadFailed(false);
    loadRazorpayScript().then((loaded) => {
      setIsScriptLoaded(loaded);
      if (!loaded) {
        setScriptLoadFailed(true);
        console.warn('Razorpay checkout.js could not be loaded. Ad-blockers or firewall might be blocking checkout.razorpay.com.');
      }
    });
  }, []);

  useEffect(() => {
    initScript();
  }, [initScript]);

  // Handle mock payment simulation (for local dev or if Razorpay script is blocked)
  const handleMockPayment = async () => {
    setIsProcessing(true);
    try {
      await api.post('/payments/verify', {
        razorpay_order_id: orderId,
        razorpay_payment_id: `pay_mock_${Date.now()}`,
        razorpay_signature: `sig_mock_${Date.now()}`,
        bookingId,
      });

      toast.success('🎉 Test payment verified! Booking confirmed.');
      onSuccess();
    } catch (err: any) {
      console.error('Mock verification error:', err);
      toast.error(err?.message || 'Verification failed');
      onErrorRef.current?.();
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePayment = useCallback(async () => {
    // If mock order, bypass client Razorpay popup directly
    if (isMock || orderId.startsWith('order_mock_')) {
      return handleMockPayment();
    }

    if (!isScriptLoaded || !window.Razorpay) {
      toast.error('Payment gateway is still loading or blocked. Please retry.');
      return;
    }

    setIsProcessing(true);

    const activeKeyId =
      keyId ||
      process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
      DEFAULT_TEST_KEY;

    // Use exact paise from backend order when available to guarantee amount consistency
    const finalAmountPaise = amountPaise || Math.round(amount * 100);

    const options: RazorpayOptions = {
      key: activeKeyId,
      amount: finalAmountPaise,
      currency,
      name: 'VoyageAI',
      description: 'Travel Package Booking',
      image: '/logo.png',
      order_id: orderId,
      prefill: {
        name: user?.name || '',
        email: user?.email || '',
        contact: user?.phone || '',
      },
      theme: {
        color: '#6366f1',
      },
      modal: {
        backdropclose: false,
        ondismiss: () => {
          setIsProcessing(false);
          toast('Payment window closed', { icon: 'ℹ️' });
          onErrorRef.current?.();
        },
      },
      handler: async (response: RazorpayResponse) => {
        try {
          // Verify with backend using Razorpay's native field names
          await api.post('/payments/verify', {
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            bookingId,
          });

          toast.success('🎉 Payment successful! Booking confirmed.');
          onSuccess();
        } catch (err: any) {
          console.error('Payment verification failed:', err);
          toast.error(err?.message || 'Payment verification failed. Contact support.');
          onErrorRef.current?.();
        } finally {
          setIsProcessing(false);
        }
      },
    };

    try {
      const rzp = new window.Razorpay(options);

      // Listen for payment failure events
      rzp.on('payment.failed', (failureResponse: any) => {
        console.error('Razorpay payment failed:', failureResponse?.error);
        toast.error(
          failureResponse?.error?.description ||
          'Payment failed. Please try a different card or UPI method.'
        );
        setIsProcessing(false);
        onErrorRef.current?.();
      });

      rzp.open();
    } catch (err: any) {
      console.error('Failed to open Razorpay modal:', err);
      setIsProcessing(false);
      toast.error(err?.message || 'Could not open payment gateway.');
      onErrorRef.current?.();
    }
  }, [isMock, isScriptLoaded, keyId, amountPaise, amount, currency, orderId, user, bookingId, onSuccess]);

  return (
    <div className="flex flex-col items-center justify-center space-y-6 py-4">
      {/* Icon */}
      <div className="w-20 h-20 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-500">
        <CreditCard className="w-10 h-10" />
      </div>

      {/* Info */}
      <div className="text-center space-y-2">
        <h3 className="text-2xl font-bold font-heading">Complete Payment</h3>
        <p className="text-surface-500 text-sm">
          You&apos;ll be taken to secure Razorpay checkout.
        </p>
        <p className="text-3xl font-bold text-primary-600 dark:text-primary-400 pt-2">
          {formatCurrency(amount)}
        </p>
        {amountPaise && amountPaise !== Math.round(amount * 100) && (
          <p className="text-xs text-amber-500">
            (Test mode gateway charge: {formatCurrency(amountPaise / 100)})
          </p>
        )}
      </div>

      {/* Gateway blocked warning (e.g. adblocker) */}
      {scriptLoadFailed && (
        <div className="w-full max-w-sm p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs flex flex-col gap-2">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            Gateway script blocked or offline
          </div>
          <p>
            An ad-blocker or firewall might be blocking <code>checkout.razorpay.com</code>.
          </p>
          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={initScript}
              className="px-3 py-1.5 rounded-lg bg-amber-200 dark:bg-amber-800 font-medium hover:opacity-90 flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" />
              Retry Loading
            </button>
            <button
              onClick={handleMockPayment}
              disabled={isProcessing}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700 flex items-center gap-1"
            >
              <CheckCircle2 className="w-3 h-3" />
              Simulate Test Payment
            </button>
          </div>
        </div>
      )}

      {/* Pay Button */}
      <button
        id="razorpay-pay-btn"
        onClick={handlePayment}
        disabled={(!isScriptLoaded && !scriptLoadFailed && !isMock) || isProcessing}
        className="w-full max-w-sm py-4 rounded-xl gradient-primary text-white font-bold text-lg shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
      >
        {isProcessing ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Processing…
          </>
        ) : !isScriptLoaded && !scriptLoadFailed && !isMock ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Loading Gateway…
          </>
        ) : isMock ? (
          <>
            <CheckCircle2 className="w-4 h-4" />
            Complete Test Payment
          </>
        ) : (
          <>
            <Lock className="w-4 h-4" />
            Pay Securely with Razorpay
          </>
        )}
      </button>

      {/* Trust badges */}
      <div className="flex flex-col items-center gap-2 text-xs text-surface-400 font-medium">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          256-bit SSL Encrypted &amp; 100% Secure
        </div>
        <div className="flex items-center gap-3 mt-1 opacity-60">
          <span className="border border-surface-300 dark:border-surface-700 rounded px-2 py-0.5 text-[10px]">UPI</span>
          <span className="border border-surface-300 dark:border-surface-700 rounded px-2 py-0.5 text-[10px]">Cards</span>
          <span className="border border-surface-300 dark:border-surface-700 rounded px-2 py-0.5 text-[10px]">Net Banking</span>
          <span className="border border-surface-300 dark:border-surface-700 rounded px-2 py-0.5 text-[10px]">Wallets</span>
        </div>
      </div>
    </div>
  );
}

// ── TypeScript declarations for the Razorpay browser SDK ──────────────────

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description?: string;
  image?: string;
  order_id: string;
  prefill?: { name?: string; email?: string; contact?: string };
  theme?: { color?: string };
  modal?: { backdropclose?: boolean; ondismiss?: () => void };
  handler: (response: RazorpayResponse) => void;
}

interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => {
      open: () => void;
      on: (event: string, handler: (data: any) => void) => void;
    };
  }
}
