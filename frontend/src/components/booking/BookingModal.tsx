'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, Users, ChevronRight, CheckCircle2, Loader2, Shield } from 'lucide-react';
import { DatePicker } from '@/components/ui/DatePicker';
import { formatCurrency, formatDate } from '@/lib/utils';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { RazorpayCheckout } from '../payment/RazorpayCheckout';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  pkg: any;
  initialTravelers: number;
  initialDate: string;
}

export function BookingModal({ isOpen, onClose, pkg, initialTravelers, initialDate }: BookingModalProps) {
  const [step, setStep] = useState(1);
  const [travelers, setTravelers] = useState(initialTravelers);
  const [startDate, setStartDate] = useState(initialDate);
  const [contactInfo, setContactInfo] = useState({ phone: '', specialRequests: '' });
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [razorpayKeyId, setRazorpayKeyId] = useState<string | null>(null);
  const [amountPaise, setAmountPaise] = useState<number | null>(null);
  const [isMock, setIsMock] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setTravelers(initialTravelers);
      setStartDate(initialDate);
      setBookingId(null);
      setOrderId(null);
      setRazorpayKeyId(null);
      setAmountPaise(null);
      setIsMock(false);
    }
  }, [isOpen, initialTravelers, initialDate]);

  if (!isOpen) return null;

  const totalPrice = pkg.price * travelers;
  const endDate = new Date(startDate);
  if (startDate) {
    endDate.setDate(endDate.getDate() + (pkg.duration || 1));
  }

  const handleCreateBooking = async () => {
    if (!startDate) {
      toast.error('Please select a start date');
      return;
    }
    if (!contactInfo.phone) {
      toast.error('Please provide a contact number');
      return;
    }

    setLoading(true);
    try {
      // 1. Create or reuse existing pending booking for this modal session
      let currentBookingId = bookingId;
      if (!currentBookingId) {
        const bookingRes = await api.post<any>('/bookings', {
          packageId: pkg.id,
          travelers,
          startDate: new Date(startDate).toISOString(),
          endDate: endDate.toISOString(),
          specialRequests: contactInfo.specialRequests || undefined,
        });
        currentBookingId = bookingRes.data.id;
        setBookingId(currentBookingId);
      }

      // 2. Create Razorpay Order
      const orderRes = await api.post<any>('/payments/create-order', {
        bookingId: currentBookingId,
        amount: totalPrice,
        currency: pkg.currency || 'INR',
      });
      
      setOrderId(orderRes.data.orderId);
      setRazorpayKeyId(orderRes.data.keyId || null);
      setAmountPaise(orderRes.data.amount || null);
      setIsMock(Boolean(orderRes.data.isMock));
      setStep(3); // Move to payment
    } catch (err: any) {
      console.error('Booking error:', err);
      toast.error(err.message || 'Failed to initialize booking');
    }
    setLoading(false);
  };

  const handlePaymentSuccess = () => {
    setStep(4); // Move to success
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-2xl bg-surface-50 dark:bg-surface-950 rounded-2xl shadow-2xl border border-surface-200 dark:border-surface-800 overflow-hidden flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-surface-200 dark:border-surface-800 bg-surface-100/50 dark:bg-surface-900/50">
            <h2 className="text-xl font-bold font-heading">Complete Your Booking</h2>
            <button onClick={onClose} className="p-2 rounded-xl hover:bg-surface-200 dark:hover:bg-surface-800 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Stepper */}
          <div className="px-6 py-4 bg-surface-100 dark:bg-surface-900 border-b border-surface-200 dark:border-surface-800">
            <div className="flex items-center justify-between max-w-md mx-auto relative">
              <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-0.5 bg-surface-200 dark:bg-surface-700 -z-10" />
              
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex flex-col items-center gap-1">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-colors ${
                    step === i ? 'bg-primary-500 border-primary-500 text-white' :
                    step > i ? 'bg-emerald-500 border-emerald-500 text-white' :
                    'bg-surface-50 dark:bg-surface-950 border-surface-300 dark:border-surface-600 text-surface-400'
                  }`}>
                    {step > i ? <CheckCircle2 className="w-5 h-5" /> : i}
                  </div>
                  <span className={`text-[10px] font-bold uppercase tracking-wider ${
                    step >= i ? 'text-primary-600 dark:text-primary-400' : 'text-surface-400'
                  }`}>
                    {i === 1 ? 'Details' : i === 2 ? 'Review' : i === 3 ? 'Payment' : 'Done'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {step === 1 && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold mb-4">Trip Details</h3>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1.5">Start Date</label>
                      <DatePicker
                        value={startDate}
                        onChange={(date) => setStartDate(date)}
                        min={new Date().toISOString().split('T')[0]}
                        placeholder="Choose start date"
                        id="booking-start-date"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1.5">Travelers</label>
                      <div className="flex items-center gap-3">
                        <button onClick={() => setTravelers(t => Math.max(1, t - 1))} className="w-12 h-12 rounded-xl border border-surface-200 dark:border-surface-700 flex items-center justify-center hover:bg-surface-100 dark:hover:bg-surface-800">-</button>
                        <span className="flex-1 text-center font-bold text-lg">{travelers}</span>
                        <button onClick={() => setTravelers(t => Math.min(pkg.maxGroupSize, t + 1))} className="w-12 h-12 rounded-xl border border-surface-200 dark:border-surface-700 flex items-center justify-center hover:bg-surface-100 dark:hover:bg-surface-800">+</button>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-bold mb-4">Contact Information</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-1.5">Phone Number *</label>
                      <input
                        type="tel"
                        value={contactInfo.phone}
                        onChange={(e) => setContactInfo(p => ({ ...p, phone: e.target.value }))}
                        placeholder="+1 (555) 000-0000"
                        className="w-full px-4 py-3 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:border-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1.5">Special Requests (Optional)</label>
                      <textarea
                        value={contactInfo.specialRequests}
                        onChange={(e) => setContactInfo(p => ({ ...p, specialRequests: e.target.value }))}
                        rows={3}
                        placeholder="Dietary requirements, room preferences, etc."
                        className="w-full px-4 py-3 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:border-primary-500 resize-none"
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                <div className="flex gap-4 p-4 rounded-xl border border-surface-200 dark:border-surface-700 bg-surface-100/50 dark:bg-surface-900/50">
                  <img src={pkg.images[0]} alt="" className="w-24 h-24 rounded-lg object-cover" />
                  <div>
                    <h3 className="font-bold text-lg leading-tight mb-1">{pkg.title}</h3>
                    <p className="text-surface-500 text-sm mb-2">{pkg.destination}, {pkg.country}</p>
                    <div className="flex gap-3 text-xs font-medium">
                      <span className="flex items-center gap-1 bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400 px-2 py-1 rounded-md">
                        <Calendar className="w-3 h-3" /> {pkg.duration} Days
                      </span>
                      <span className="flex items-center gap-1 bg-surface-200 text-surface-700 dark:bg-surface-800 dark:text-surface-300 px-2 py-1 rounded-md">
                        <Users className="w-3 h-3" /> {travelers} Guests
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 p-4 rounded-xl border border-surface-200 dark:border-surface-700">
                  <h4 className="font-bold border-b border-surface-200 dark:border-surface-700 pb-2 mb-3">Price Breakdown</h4>
                  <div className="flex justify-between text-sm">
                    <span className="text-surface-500">{formatCurrency(pkg.price)} × {travelers} travelers</span>
                    <span>{formatCurrency(totalPrice)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-surface-500">Taxes & Fees</span>
                    <span className="text-emerald-500">Included</span>
                  </div>
                  <div className="pt-3 mt-3 border-t border-surface-200 dark:border-surface-700 flex justify-between items-center">
                    <span className="font-bold text-lg">Total</span>
                    <span className="font-bold text-2xl text-primary-600 dark:text-primary-400">{formatCurrency(totalPrice)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300 text-sm">
                  <Shield className="w-8 h-8 flex-shrink-0" />
                  <p>Your booking is protected by VoyageAI guarantee. Secure payment processing.</p>
                </div>
              </motion.div>
            )}

            {step === 3 && bookingId && orderId && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="py-8">
                <RazorpayCheckout
                  bookingId={bookingId}
                  orderId={orderId}
                  keyId={razorpayKeyId || undefined}
                  amount={totalPrice}
                  amountPaise={amountPaise || undefined}
                  currency={pkg.currency || 'INR'}
                  isMock={isMock}
                  onSuccess={handlePaymentSuccess}
                  onError={() => {}}
                />
              </motion.div>
            )}

            {step === 4 && (
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="py-12 text-center">
                <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-500 mx-auto flex items-center justify-center mb-6">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <h3 className="text-2xl font-bold font-heading mb-2">Booking Confirmed!</h3>
                <p className="text-surface-500 mb-8 max-w-md mx-auto">
                  Your trip to {pkg.destination} is successfully booked. We&apos;ve sent the confirmation details to your email.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <button onClick={onClose} className="w-full sm:w-auto px-6 py-3 rounded-xl border border-surface-200 dark:border-surface-700 font-bold hover:bg-surface-100 dark:hover:bg-surface-800">
                    Close
                  </button>
                  <a href="/dashboard" className="w-full sm:w-auto px-6 py-3 rounded-xl gradient-primary text-white font-bold text-center">
                    View in Dashboard
                  </a>
                </div>
              </motion.div>
            )}
          </div>

          {/* Footer Navigation */}
          {step < 3 && (
            <div className="p-6 border-t border-surface-200 dark:border-surface-800 bg-surface-100/50 dark:bg-surface-900/50 flex justify-between gap-4">
              <button
                onClick={() => step === 1 ? onClose() : setStep(1)}
                className="px-6 py-3 rounded-xl font-bold text-surface-600 dark:text-surface-300 hover:bg-surface-200 dark:hover:bg-surface-800 transition-colors"
              >
                {step === 1 ? 'Cancel' : 'Back'}
              </button>
              
              <button
                onClick={() => step === 1 ? setStep(2) : handleCreateBooking()}
                disabled={loading || (step === 1 && (!startDate || !contactInfo.phone))}
                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-8 py-3 rounded-xl gradient-primary text-white font-bold shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 transition-all disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                  <>
                    {step === 1 ? 'Continue to Review' : 'Proceed to Payment'}
                    <ChevronRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
