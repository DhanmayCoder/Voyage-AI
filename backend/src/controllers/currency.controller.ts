import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { sendSuccess } from '../utils/apiResponse';

// Hardcoded fallback rates relative to USD for demonstration
// In a production app, these would be fetched from an API like ExchangeRate-API or Fixer.io
const MOCK_RATES: Record<string, number> = {
  USD: 1,
  INR: 83.5,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 155.4,
  AUD: 1.52,
  CAD: 1.37,
};

export const getRates = asyncHandler(async (req: Request, res: Response) => {
  const base = (req.query.base as string) || 'USD';
  
  // Convert all rates relative to the requested base currency
  const baseRate = MOCK_RATES[base];
  if (!baseRate) {
    return res.status(400).json({ success: false, message: 'Invalid base currency' });
  }

  const rates: Record<string, number> = {};
  for (const [currency, rate] of Object.entries(MOCK_RATES)) {
    rates[currency] = rate / baseRate;
  }

  sendSuccess(res, { base, rates });
});

export const convertCurrency = asyncHandler(async (req: Request, res: Response) => {
  const { amount, from, to } = req.query;

  if (!amount || !from || !to) {
    return res.status(400).json({ success: false, message: 'Missing required parameters: amount, from, to' });
  }

  const fromRate = MOCK_RATES[from as string];
  const toRate = MOCK_RATES[to as string];

  if (!fromRate || !toRate) {
    return res.status(400).json({ success: false, message: 'Invalid currency code' });
  }

  const amountNum = parseFloat(amount as string);
  const convertedAmount = (amountNum / fromRate) * toRate;

  sendSuccess(res, {
    originalAmount: amountNum,
    convertedAmount: Number(convertedAmount.toFixed(2)),
    from,
    to,
    rate: toRate / fromRate
  });
});
