'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageCircle, X, Send, Sparkles, Loader2, Bot, User as UserIcon,
  MapPin, Calendar, DollarSign, Plane, Wifi, WifiOff, AlertCircle,
} from 'lucide-react';
import api from '@/lib/api';

/** Generate a simple UUID v4 for guest sessions */
function generateSessionId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  isError?: boolean;
}

type AIStatus = 'checking' | 'ready' | 'offline';

const QUICK_PROMPTS = [
  { icon: MapPin, text: 'Best places to visit in Japan' },
  { icon: Calendar, text: 'Plan a 5-day trip to Bali' },
  { icon: DollarSign, text: 'Budget-friendly European destinations' },
  { icon: Plane, text: 'Suggest a weekend getaway from Delhi' },
];

// Gemini logo SVG (colored)
function GeminiIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M14 2C14 8.627 8.627 14 2 14C8.627 14 14 19.373 14 26C14 19.373 19.373 14 26 14C19.373 14 14 8.627 14 2Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function AIChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [aiStatus, setAiStatus] = useState<AIStatus>('checking');
  const [aiModel, setAiModel] = useState<string>('gemini-1.5-flash');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: "Hi! I'm VoyageAI's AI travel assistant, powered by LangChain + Gemini 🌍✨\n\nI can help you plan trips, check live weather, find top attractions, and much more. What would you like to explore?",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // ── Session ID (persisted across page refreshes) ────────
  const [sessionId] = useState<string>(() => {
    if (typeof window === 'undefined') return generateSessionId();
    const stored = sessionStorage.getItem('voyage_chat_session');
    if (stored) return stored;
    const fresh = generateSessionId();
    sessionStorage.setItem('voyage_chat_session', fresh);
    return fresh;
  });

  // ── Check Gemini AI status on mount ────────────────────
  const checkAIStatus = useCallback(async () => {
    setAiStatus('checking');
    try {
      const res = await api.get<any>('/chat/health');
      if (res.data?.ready) {
        setAiStatus('ready');
        setAiModel(res.data.model || 'gemini-3.1-flash-lite');
        // Clear any prior transient key-error
        setMessages(prev => prev.filter(m => m.id !== 'key-error'));
      } else {
        setAiStatus('offline');
        // Show keyError in a message if present
        if (res.data?.keyError) {
          setMessages(prev => [
            ...prev.filter(m => m.id !== 'key-error'),
            {
              id: 'key-error',
              role: 'assistant' as const,
              content: `⚠️ **Gemini API Key Error:**\n${res.data.keyError}\n\nCheck your GEMINI_API_KEY in the .env file.`,
              timestamp: new Date(),
              isError: true,
            },
          ]);
        }
      }
    } catch {
      setAiStatus('offline');
    }
  }, []);

  useEffect(() => {
    checkAIStatus();
  }, [checkAIStatus]);

  // ── Scroll & focus ──────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  // ── Send message ────────────────────────────────────────
  const sendMessage = async (text: string) => {
    if (!text.trim() || isTyping) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      // History is now managed server-side via LangChain BufferWindowMemory.
      // We only send the current message + a sessionId so the server can
      // look up the right memory store.
      const res = await api.post<any>('/chat', {
        message: text,
        sessionId,
      });

      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: res.data?.reply || "I'm sorry, I couldn't process that. Please try again!",
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, botMsg]);
      // Mark AI as ready since we got a successful response
      if (aiStatus !== 'ready') setAiStatus('ready');
    } catch (err: any) {
      const isNetworkErr =
        err?.message?.includes('Failed to fetch') ||
        err?.message?.includes('Network') ||
        err?.status === undefined;

      // Extract the real error message from the API response
      const apiMessage = err?.data?.message || err?.message || 'Something went wrong';

      if (isNetworkErr) {
        setAiStatus('offline');
      }

      const errMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: isNetworkErr
          ? '⚠️ **Cannot connect to the AI server.** Make sure the backend is running at `localhost:4000`.'
          : `⚠️ **Gemini Error:** ${apiMessage}`,
        timestamp: new Date(),
        isError: true,
      };
      setMessages(prev => [...prev, errMsg]);
    }

    setIsTyping(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  // ── Status badge ────────────────────────────────────────
  const StatusBadge = () => {
    if (aiStatus === 'checking') {
      return (
        <span className="flex items-center gap-1 text-white/50 text-xs">
          <Loader2 className="w-2.5 h-2.5 animate-spin" /> Connecting...
        </span>
      );
    }
    if (aiStatus === 'ready') {
      return (
        <span className="flex items-center gap-1 text-emerald-300 text-xs">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-lg shadow-emerald-400/50 animate-pulse" />
          {aiModel.includes('gemini') ? 'Gemini AI • Live' : `${aiModel} • Live`}
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 text-red-300 text-xs">
        <WifiOff className="w-2.5 h-2.5" /> Offline — start backend
      </span>
    );
  };

  return (
    <>
      {/* ── Floating Button ─────────────────────────────── */}
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        id="ai-chatbot-toggle"
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-2xl gradient-primary text-white shadow-2xl shadow-primary-500/40 flex items-center justify-center"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        aria-label="Toggle AI chat"
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
              <X className="w-6 h-6" />
            </motion.div>
          ) : (
            <motion.div key="open" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
              <MessageCircle className="w-6 h-6" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Status dot on button */}
        <span className={`absolute top-1 right-1 w-3 h-3 rounded-full border-2 border-white ${
          aiStatus === 'ready' ? 'bg-emerald-400' :
          aiStatus === 'offline' ? 'bg-red-400' :
          'bg-yellow-400 animate-pulse'
        }`} />
      </motion.button>

      {/* ── Chat Panel ──────────────────────────────────── */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed bottom-24 right-6 z-50 w-[390px] max-w-[calc(100vw-3rem)] h-[580px] max-h-[calc(100vh-8rem)] flex flex-col rounded-2xl shadow-2xl border border-white/10 overflow-hidden"
            style={{
              background: 'oklch(0.985 0 0 / 0.97)',
              backdropFilter: 'blur(24px) saturate(1.8)',
            }}
          >
            {/* ── Header ─────────────────────────────────── */}
            <div className="gradient-hero p-4 text-white flex items-center gap-3 flex-shrink-0">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0 relative">
                <GeminiIcon className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm">VoyageAI Assistant</h3>
                  <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded-full font-medium tracking-wide">
                    Gemini
                  </span>
                </div>
                <StatusBadge />
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 transition-colors flex-shrink-0"
                aria-label="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* ── Offline Banner ─────────────────────────── */}
            <AnimatePresence>
              {aiStatus === 'offline' && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="bg-red-50 dark:bg-red-900/20 border-b border-red-200 dark:border-red-800 px-4 py-2 flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                  <p className="text-xs text-red-600 dark:text-red-400">
                    Backend offline. Run{' '}
                    <code className="bg-red-100 dark:bg-red-800/40 px-1 rounded font-mono">
                      npm run dev
                    </code>{' '}
                    in the backend folder.{' '}
                    <button
                      onClick={checkAIStatus}
                      className="underline font-medium hover:no-underline"
                    >
                      Retry
                    </button>
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* ── Messages ────────────────────────────────── */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                >
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    msg.role === 'assistant'
                      ? 'gradient-primary text-white'
                      : 'bg-surface-200 dark:bg-surface-700 text-surface-600 dark:text-surface-300'
                  }`}>
                    {msg.role === 'assistant' ? (
                      <GeminiIcon className="w-3.5 h-3.5 text-white" />
                    ) : (
                      <UserIcon className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'gradient-primary text-white rounded-br-md'
                      : msg.isError
                      ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-bl-md'
                      : 'bg-surface-100 dark:bg-surface-800 rounded-bl-md'
                  }`}>
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </motion.div>
              ))}

              {/* ── Typing Indicator ─────────────────────── */}
              {isTyping && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex gap-2.5"
                >
                  <div className="w-7 h-7 rounded-lg gradient-primary text-white flex items-center justify-center">
                    <GeminiIcon className="w-3.5 h-3.5 text-white" />
                  </div>
                  <div className="px-4 py-3 rounded-2xl rounded-bl-md bg-surface-100 dark:bg-surface-800">
                    <div className="flex gap-1 items-center">
                      {[0, 1, 2].map(i => (
                        <motion.div
                          key={i}
                          className="w-2 h-2 rounded-full bg-primary-400"
                          animate={{ y: [0, -6, 0] }}
                          transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                        />
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ── Quick Prompts ────────────────────────── */}
              {messages.length <= 1 && !isTyping && (
                <div className="space-y-2 pt-2">
                  <p className="text-xs text-surface-400 font-medium">Try asking:</p>
                  {QUICK_PROMPTS.map((prompt, i) => (
                    <motion.button
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.08 }}
                      onClick={() => sendMessage(prompt.text)}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 text-sm text-left hover:bg-surface-50 dark:hover:bg-surface-800 hover:border-primary-300 dark:hover:border-primary-600 transition-all"
                    >
                      <prompt.icon className="w-4 h-4 text-primary-500 flex-shrink-0" />
                      <span>{prompt.text}</span>
                    </motion.button>
                  ))}
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* ── Input ───────────────────────────────────── */}
            <form
              onSubmit={handleSubmit}
              className="p-3 border-t border-surface-200 dark:border-surface-800 flex-shrink-0 bg-white/50 dark:bg-surface-900/50"
            >
              <div className="flex gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  id="ai-chat-input"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={aiStatus === 'offline' ? 'Backend offline...' : 'Ask about destinations, planning...'}
                  disabled={isTyping || aiStatus === 'offline'}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:border-primary-500 focus:outline-none disabled:opacity-50 transition-colors"
                />
                <button
                  type="submit"
                  id="ai-chat-send"
                  disabled={isTyping || !input.trim() || aiStatus === 'offline'}
                  className="px-3 py-2.5 rounded-xl gradient-primary text-white disabled:opacity-50 transition-all hover:shadow-lg hover:shadow-primary-500/25"
                >
                  {isTyping ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-center text-[10px] text-surface-400 mt-2">
                Powered by{' '}
                <span className="text-primary-500 font-semibold">LangChain + Gemini AI</span>
              </p>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dark mode panel fix */}
      <style jsx global>{`
        .dark .fixed[style*="oklch(0.985"] {
          background: oklch(0.13 0.02 265 / 0.97) !important;
        }
      `}</style>
    </>
  );
}
