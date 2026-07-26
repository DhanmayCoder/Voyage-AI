'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageCircle, Send, Sparkles, Loader2, Bot, User as UserIcon,
  ChevronDown, ChevronUp, Wand2,
} from 'lucide-react';
import api from '@/lib/api';

interface PlannerChatProps {
  destination: string;
  duration: number;
  budget: number;
  travelStyle: string;
  interests: string[];
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

const PLANNER_QUICK_PROMPTS = (destination: string) => [
  `What are the best local restaurants in ${destination}?`,
  `What should I pack for ${destination}?`,
  `Is ${destination} safe for tourists?`,
  `What's the best way to get around ${destination}?`,
];

export function PlannerChat({ destination, duration, budget, travelStyle, interests }: PlannerChatProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `🗺️ Your **${duration}-day ${destination}** itinerary is ready! I'm your Gemini AI travel assistant. Ask me anything about your trip — local tips, food, safety, packing, and more!`,
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isExpanded) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [messages, isExpanded]);

  const contextHistory = [
    {
      role: 'assistant',
      content: `I'm helping a traveler plan a ${duration}-day trip to ${destination} with a budget of ₹${budget.toLocaleString('en-IN')}. Their travel style is ${travelStyle} and they're interested in: ${interests.join(', ')}.`,
    },
  ];

  const sendMessage = async (text: string) => {
    if (!text.trim() || isTyping) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const history = [
        ...contextHistory,
        ...messages.slice(1).map(m => ({ role: m.role, content: m.content })),
      ];

      const res = await api.post<any>('/chat', {
        message: text,
        history,
      });

      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: res.data?.reply || "I couldn't get a response. Please try again.",
      };
      setMessages(prev => [...prev, botMsg]);
    } catch {
      const errMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '⚠️ Could not reach Gemini AI right now. Make sure the backend server is running.',
      };
      setMessages(prev => [...prev, errMsg]);
    }

    setIsTyping(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const quickPrompts = PLANNER_QUICK_PROMPTS(destination);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="rounded-2xl border border-surface-200 dark:border-surface-700 overflow-hidden shadow-lg"
    >
      {/* Header — always visible */}
      <button
        onClick={() => setIsExpanded(e => !e)}
        className="w-full flex items-center gap-3 p-4 gradient-hero text-white hover:opacity-95 transition-opacity"
      >
        <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
          <Wand2 className="w-4 h-4" />
        </div>
        <div className="flex-1 text-left">
          <p className="font-bold text-sm">Ask Gemini AI About Your Trip</p>
          <p className="text-white/60 text-xs">Get local tips, safety info, packing advice &amp; more</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full font-medium">
            Gemini 2.0
          </span>
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-white/70" />
          ) : (
            <ChevronDown className="w-4 h-4 text-white/70" />
          )}
        </div>
      </button>

      {/* Collapsible Chat Body */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          >
            {/* Messages */}
            <div className="h-72 overflow-y-auto p-4 space-y-3 bg-white dark:bg-surface-900">
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                >
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-white ${
                    msg.role === 'assistant' ? 'gradient-primary' : 'bg-surface-300 dark:bg-surface-600'
                  }`}>
                    {msg.role === 'assistant' ? <Bot className="w-3.5 h-3.5" /> : <UserIcon className="w-3.5 h-3.5" />}
                  </div>
                  <div className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'gradient-primary text-white rounded-br-md'
                      : 'bg-surface-100 dark:bg-surface-800 rounded-bl-md'
                  }`}>
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </motion.div>
              ))}

              {/* Typing Indicator */}
              {isTyping && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex gap-2.5"
                >
                  <div className="w-7 h-7 rounded-lg gradient-primary text-white flex items-center justify-center">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                  <div className="px-4 py-3 rounded-2xl rounded-bl-md bg-surface-100 dark:bg-surface-800">
                    <div className="flex gap-1">
                      {[0, 1, 2].map(i => (
                        <motion.div
                          key={i}
                          className="w-2 h-2 rounded-full bg-primary-400"
                          animate={{ y: [0, -5, 0] }}
                          transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                        />
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompts */}
            {messages.length <= 1 && (
              <div className="px-4 py-3 bg-surface-50 dark:bg-surface-800/50 border-t border-surface-100 dark:border-surface-700">
                <p className="text-xs text-surface-400 font-medium mb-2">Quick questions:</p>
                <div className="flex flex-wrap gap-2">
                  {quickPrompts.map((prompt, i) => (
                    <button
                      key={i}
                      onClick={() => sendMessage(prompt)}
                      className="text-xs px-3 py-1.5 rounded-full border border-surface-200 dark:border-surface-600 hover:border-primary-400 hover:text-primary-600 dark:hover:text-primary-400 transition-all"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input */}
            <form
              onSubmit={handleSubmit}
              className="p-3 border-t border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 flex gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Ask about ${destination}...`}
                disabled={isTyping}
                className="flex-1 px-4 py-2 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:border-primary-500 focus:outline-none disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={isTyping || !input.trim()}
                className="px-3 py-2 rounded-xl gradient-primary text-white disabled:opacity-50 transition-all hover:shadow-lg hover:shadow-primary-500/25"
              >
                {isTyping ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
