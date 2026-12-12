import { Request, Response } from 'express';
import { PaymentService } from '../services/payment.service';
import { asyncHandler } from '../middleware/errorHandler';
import { sendSuccess, sendCreated } from '../utils/apiResponse';

export const createOrder = asyncHandler(async (req: Request, res: Response) => {
  const { bookingId, amount, currency } = req.body;
  const order = await PaymentService.createOrder(bookingId, amount || 0, currency);
  sendCreated(res, order, 'Payment order created');
});

export const verifyPayment = asyncHandler(async (req: Request, res: Response) => {
  // Accept both Razorpay's snake_case format and our camelCase format
  const razorpayOrderId =
    req.body.razorpayOrderId || req.body.razorpay_order_id;
  const razorpayPaymentId =
    req.body.razorpayPaymentId || req.body.razorpay_payment_id;
  const razorpaySignature =
    req.body.razorpaySignature || req.body.razorpay_signature;
  const bookingId = req.body.bookingId;

  const payment = await PaymentService.verifyPayment(
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    bookingId
  );
  sendSuccess(res, payment, 'Payment verified successfully');
});

export const getPaymentStatus = asyncHandler(async (req: Request, res: Response) => {
  const payment = await PaymentService.getPaymentStatus(req.params.id as string);
  sendSuccess(res, payment);
});
