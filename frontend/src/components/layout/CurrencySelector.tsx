'use client';

import { useEffect, useState } from 'react';
import { useCurrencyStore } from '@/stores/currencyStore';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
];

export function CurrencySelector() {
  const { currency, setCurrency, fetchRates } = useCurrencyStore();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    fetchRates();
  }, [fetchRates]);

  const selected = CURRENCIES.find(c => c.code === currency) || CURRENCIES[0];

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-surface-600 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
      >
        <Globe className="w-4 h-4" />
        <span>{selected.code}</span>
        <ChevronDown className="w-3 h-3 opacity-50" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute right-0 mt-2 w-48 py-2 bg-surface-50 dark:bg-surface-900 rounded-xl shadow-xl border border-surface-200 dark:border-surface-800 z-50 overflow-hidden"
            >
              {CURRENCIES.map(c => (
                <button
                  key={c.code}
                  onClick={() => {
                    setCurrency(c.code);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-4 py-2 text-sm hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors ${
                    currency === c.code ? 'text-primary-600 dark:text-primary-400 font-bold bg-primary-50/50 dark:bg-primary-900/10' : 'text-surface-600 dark:text-surface-300'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="w-5 text-center font-medium opacity-60">{c.symbol}</span>
                    {c.code}
                  </span>
                  {currency === c.code && <Check className="w-4 h-4" />}
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
