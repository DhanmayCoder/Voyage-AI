import crypto from 'crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env';
import prisma from '../config/prisma';
import { AppError } from '../middleware/errorHandler';

/**
 * Lazily initialise the Razorpay SDK only when credentials are present.
 * Falls back to mock mode when keys are missing (local dev without Razorpay).
 */
function getRazorpayInstance(): Razorpay | null {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) return null;
  return new Razorpay({
    key_id: env.RAZORPAY_KEY_ID,
    key_secret: env.RAZORPAY_KEY_SECRET,
  });
}

/**
 * Razorpay payment integration service.
 * Supports test mode and production mode.
 */
export class PaymentService {
  /**
   * Create a Razorpay order for a booking.
   */
  static async createOrder(bookingId: string, amount: number, currency = 'INR') {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { payment: true },
    });

    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    if (booking.payment?.status === 'CAPTURED') {
      throw new AppError('Payment already completed for this booking', 400);
    }

    // Use booking's totalPrice if the caller didn't send an explicit amount
    const orderAmount = amount || booking.totalPrice;

    const rzp = getRazorpayInstance();

    if (!rzp) {
      // ── Mock order for development without Razorpay keys ──
      const mockOrderId = `order_mock_${Date.now()}`;
      const payment = await prisma.payment.upsert({
        where: { bookingId },
        create: {
          bookingId,
          amount: orderAmount,
          currency,
          razorpayOrderId: mockOrderId,
          receiptId: `receipt_${bookingId}`,
        },
        update: {
          amount: orderAmount,
          currency,
          razorpayOrderId: mockOrderId,
          status: 'PENDING',
        },
      });

      return {
        orderId: mockOrderId,
        amount: Math.round(orderAmount * 100), // Razorpay uses paise
        currency,
        paymentId: payment.id,
        keyId: 'rzp_test_mock',
        isMock: true,
      };
    }

    try {
      // Razorpay standard test mode enforces a maximum limit of ₹5,00,000 (50,000,000 paise) per transaction.
      // To allow testing high-value packages (e.g. Maldives or large groups), cap test orders at ₹5,00,000.
      const isTestMode = !env.RAZORPAY_KEY_ID || env.RAZORPAY_KEY_ID.startsWith('rzp_test_');
      const targetPaise = Math.round(orderAmount * 100);
      const orderPaise = isTestMode ? Math.min(targetPaise, 50000000) : targetPaise;
      const safeReceipt = `rcpt_${bookingId.slice(-25)}`;

      // ── Create Razorpay order via official SDK ──
      const order = await rzp.orders.create({
        amount: orderPaise,
        currency,
        receipt: safeReceipt,
        notes: { bookingId },
      });

      // Save payment record
      const payment = await prisma.payment.upsert({
        where: { bookingId },
        create: {
          bookingId,
          amount: orderAmount,
          currency,
          razorpayOrderId: order.id,
          receiptId: (order as any).receipt || safeReceipt,
        },
        update: {
          amount: orderAmount,
          currency,
          razorpayOrderId: order.id,
          status: 'PENDING',
        },
      });

      return {
        orderId: order.id,
        amount: order.amount, // exact paise for checkout options
        displayAmount: orderAmount,
        currency: order.currency,
        paymentId: payment.id,
        keyId: env.RAZORPAY_KEY_ID,
        isMock: false,
      };
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      console.error('Payment order error:', error?.error || error?.message || error);
      const detailedMessage =
        error?.error?.description ||
        error?.message ||
        'Payment service encountered an error creating order';
      throw new AppError(detailedMessage, 400);
    }
  }

  /**
   * Verify a completed Razorpay payment.
   * Field names follow Razorpay's webhook/checkout response convention.
   */
  static async verifyPayment(
    razorpayOrderId: string,
    razorpayPaymentId: string,
    razorpaySignature: string,
    bookingId?: string
  ) {
    let payment = await prisma.payment.findUnique({
      where: { razorpayOrderId },
      include: { booking: true },
    });

    if (!payment && bookingId) {
      payment = await prisma.payment.findUnique({
        where: { bookingId },
        include: { booking: true },
      });
    }

    if (!payment) {
      throw new AppError('Payment record not found', 404);
    }

    // ── Mock verification (no real secret or mock order / payment) ──
    if (
      !env.RAZORPAY_KEY_SECRET ||
      razorpayOrderId.startsWith('order_mock_') ||
      razorpayPaymentId.startsWith('pay_mock_')
    ) {
      const updatedPayment = await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: 'CAPTURED',
          razorpayPaymentId,
          razorpaySignature,
          method: 'RAZORPAY',
          paidAt: new Date(),
        },
      });

      await prisma.booking.update({
        where: { id: payment.bookingId },
        data: {
          status: 'CONFIRMED',
          confirmedAt: new Date(),
        },
      });

      return updatedPayment;
    }

    // ── HMAC-SHA256 signature verification ──
    const expectedSignature = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    if (expectedSignature !== razorpaySignature) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: 'FAILED',
          errorDescription: 'Signature verification failed',
        },
      });
      throw new AppError('Payment verification failed — invalid signature', 400);
    }

    // ── Update payment and booking status on success ──
    const updatedPayment = await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'CAPTURED',
        razorpayPaymentId,
        razorpaySignature,
        method: 'RAZORPAY',
        paidAt: new Date(),
      },
    });

    await prisma.booking.update({
      where: { id: payment.bookingId },
      data: {
        status: 'CONFIRMED',
        confirmedAt: new Date(),
      },
    });

    return updatedPayment;
  }

  /**
   * Get payment status.
   */
  static async getPaymentStatus(paymentId: string) {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        booking: {
          select: { id: true, status: true, totalPrice: true },
        },
      },
    });

    if (!payment) {
      throw new AppError('Payment not found', 404);
    }

    return payment;
  }
}
