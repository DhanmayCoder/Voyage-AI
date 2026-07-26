'use client';

import { useEffect, useState, useCallback } from 'react';
import { CreditCard, ShieldCheck, Loader2, Lock } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { formatCurrency } from '@/lib/utils';
import api from '@/lib/api';
import toast from 'react-hot-toast';

interface RazorpayCheckoutProps {
  bookingId: string;
  orderId: string;
  amount: number; // Amount in INR (rupees, NOT paise)
  currency?: string;
  onSuccess: () => void;
  onError: () => void;
}

/** Load the Razorpay checkout.js script once and resolve when ready */
function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    const scriptId = 'razorpay-checkout-script';

    if (document.getElementById(scriptId)) {
      // Already loaded
      resolve(true);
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
  amount,
  currency = 'INR',
  onSuccess,
  onError,
}: RazorpayCheckoutProps) {
  const { user } = useAuthStore();
  const [isScriptLoaded, setIsScriptLoaded] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    loadRazorpayScript().then((loaded) => {
      if (!loaded) {
        toast.error('Failed to load payment gateway. Check your connection.');
        onError();
      }
      setIsScriptLoaded(loaded);
    });
  }, [onError]);

  const handlePayment = useCallback(async () => {
    if (!isScriptLoaded || !window.Razorpay) {
      toast.error('Payment gateway is not ready yet. Please wait.');
      return;
    }

    setIsProcessing(true);

    const keyId =
      process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_placeholder';

    const options: RazorpayOptions = {
      key: keyId,
      amount: Math.round(amount * 100), // Razorpay expects paise
      currency,
      name: 'VoyageAI',
      description: 'Travel Package Booking',
      image: '/logo.png', // optional — safe to omit if not present
      order_id: orderId,
      prefill: {
        name: user?.name || '',
        email: user?.email || '',
        contact: user?.phone || '',
      },
      theme: {
        color: '#6366f1', // indigo-500 matching the app's primary
      },
      modal: {
        backdropclose: false,
        ondismiss: () => {
          setIsProcessing(false);
          toast('Payment cancelled', { icon: '⚠️' });
          onError();
        },
      },
      handler: async (response: RazorpayResponse) => {
        try {
          // Verify with backend using Razorpay's native field names
          await api.post('/payments/verify', {
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            bookingId, // extra context (optional, but helpful)
          });

          toast.success('🎉 Payment successful! Booking confirmed.');
          onSuccess();
        } catch (err: any) {
          console.error('Payment verification failed:', err);
          toast.error(err?.message || 'Payment verification failed. Contact support.');
          onError();
        } finally {
          setIsProcessing(false);
        }
      },
    };

    try {
      const rzp = new window.Razorpay(options);

      // Listen for payment failure events
      rzp.on('payment.failed', (failureResponse: any) => {
        console.error('Razorpay payment failed:', failureResponse.error);
        toast.error(
          failureResponse.error?.description ||
          'Payment failed. Please try again.'
        );
        setIsProcessing(false);
        onError();
      });

      rzp.open();
    } catch (err) {
      console.error('Failed to open Razorpay:', err);
      setIsProcessing(false);
      toast.error('Could not open payment gateway.');
      onError();
    }
  }, [isScriptLoaded, orderId, amount, currency, user, bookingId, onSuccess, onError]);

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
          You&apos;ll be taken to a secure Razorpay checkout.
        </p>
        <p className="text-3xl font-bold text-primary-600 dark:text-primary-400 pt-2">
          {formatCurrency(amount)}
        </p>
      </div>

      {/* Pay Button */}
      <button
        id="razorpay-pay-btn"
        onClick={handlePayment}
        disabled={!isScriptLoaded || isProcessing}
        className="w-full max-w-sm py-4 rounded-xl gradient-primary text-white font-bold text-lg shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
      >
        {isProcessing ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Processing…
          </>
        ) : !isScriptLoaded ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Loading Gateway…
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
