import { useCurrencyStore } from '@/stores/currencyStore';
import { formatCurrency as utilFormatCurrency } from '@/lib/utils';

export function useCurrency() {
  const { currency, convert } = useCurrencyStore();

  const formatPrice = (amountInINR: number) => {
    const convertedAmount = convert(amountInINR, 'INR');
    
    // We adjust format for JPY since it has no decimals
    const fractionDigits = ['JPY', 'KRW'].includes(currency) ? 0 : 2;
    
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(convertedAmount);
  };

  return { formatPrice, currency };
}
