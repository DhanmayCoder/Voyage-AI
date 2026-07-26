import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '@/lib/api';

interface CurrencyState {
  currency: string;
  rates: Record<string, number>;
  loading: boolean;
  setCurrency: (currency: string) => void;
  fetchRates: () => Promise<void>;
  convert: (amount: number, fromCurrency?: string) => number;
}

export const useCurrencyStore = create<CurrencyState>()(
  persist(
    (set, get) => ({
      currency: 'INR',
      rates: { INR: 1 }, // Default base
      loading: false,

      setCurrency: (currency: string) => {
        set({ currency });
        get().fetchRates(); // Fetch new rates relative to this currency
      },

      fetchRates: async () => {
        set({ loading: true });
        try {
          const { currency } = get();
          const res = await api.get<any>('/currency/rates', { base: currency });
          if (res.success && res.data?.rates) {
            set({ rates: res.data.rates });
          }
        } catch (error) {
          console.error('Failed to fetch currency rates', error);
        } finally {
          set({ loading: false });
        }
      },

      convert: (amount: number, fromCurrency: string = 'INR') => {
        const { currency, rates } = get();
        if (fromCurrency === currency) return amount;
        
        // If we have the direct rate from our base
        if (rates[fromCurrency]) {
          return amount / rates[fromCurrency];
        }
        
        return amount; // Fallback
      }
    }),
    {
      name: 'voyageai-currency',
    }
  )
);
