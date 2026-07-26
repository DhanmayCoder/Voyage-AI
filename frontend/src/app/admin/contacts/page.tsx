'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare, Search, ChevronLeft, ChevronRight, Mail, Clock,
  Eye, Send, Loader2, Check, X, Inbox,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { formatDate } from '@/lib/utils';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import Link from 'next/link';

const STATUS_TABS = ['ALL', 'UNREAD', 'READ', 'REPLIED'];

export default function AdminContactsPage() {
  const { user, isAuthenticated } = useAuthStore();
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedMsg, setSelectedMsg] = useState<any | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replying, setReplying] = useState(false);
  const limit = 15;

  const fetchMessages = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit };
      if (statusFilter !== 'ALL') params.status = statusFilter;
      const res = await api.get<any>('/admin/contacts', params);
      setMessages(res.data || []);
      setTotal(res.pagination?.total || 0);
    } catch {
      toast.error('Failed to load messages');
    }
    setLoading(false);
  }, [page, statusFilter]);

  useEffect(() => {
    if (isAuthenticated && user?.role === 'ADMIN') fetchMessages();
  }, [isAuthenticated, user, fetchMessages]);

  const openMessage = (msg: any) => {
    setSelectedMsg(msg);
    setReplyText('');
    // Mark as read if unread
    if (msg.status === 'UNREAD') {
      api.put(`/contacts/${msg.id}/status`, { status: 'READ' }).then(() => {
        setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, status: 'READ' } : m));
      }).catch(() => {});
    }
  };

  const handleReply = async () => {
    if (!replyText.trim() || !selectedMsg) return;
    setReplying(true);
    try {
      await api.post(`/contacts/${selectedMsg.id}/reply`, { message: replyText });
      setMessages(prev => prev.map(m => m.id === selectedMsg.id ? { ...m, status: 'REPLIED' } : m));
      setSelectedMsg({ ...selectedMsg, status: 'REPLIED' });
      toast.success('Reply sent');
      setReplyText('');
    } catch {
      toast.error('Failed to send reply');
    }
    setReplying(false);
  };

  if (!isAuthenticated || user?.role !== 'ADMIN') {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🔒</div>
          <h2 className="text-2xl font-bold mb-2">Admin Access Required</h2>
          <Link href="/auth/login" className="px-6 py-3 rounded-xl gradient-primary text-white font-bold">Sign In</Link>
        </div>
      </div>
    );
  }

  const totalPages = Math.ceil(total / limit);
  const unreadCount = messages.filter(m => m.status === 'UNREAD').length;

  return (
    <div className="min-h-screen pt-20 bg-surface-50 dark:bg-surface-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 mb-2 text-sm text-surface-400">
          <Link href="/admin" className="hover:text-primary-500">Admin</Link>
          <ChevronRight className="w-3 h-3" />
          <span>Messages</span>
        </div>

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold font-heading flex items-center gap-2">
              <MessageSquare className="w-6 h-6 text-primary-500" /> Contact Messages
            </h1>
            <p className="text-surface-500 text-sm mt-1">
              {total} messages{unreadCount > 0 && <span className="text-primary-500 font-medium"> · {unreadCount} unread</span>}
            </p>
          </div>
        </div>

        {/* Status Tabs */}
        <div className="flex gap-2 mb-6">
          {STATUS_TABS.map(s => (
            <button
              key={s}
              onClick={() => { setStatusFilter(s); setPage(1); }}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                statusFilter === s
                  ? 'gradient-primary text-white shadow-lg shadow-primary-500/25'
                  : 'border border-surface-200 dark:border-surface-700 hover:border-primary-500'
              }`}
            >
              {s === 'ALL' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Message List */}
          <div className="lg:col-span-2 glass-card overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
              </div>
            ) : messages.length === 0 ? (
              <div className="text-center py-20">
                <Inbox className="w-12 h-12 mx-auto mb-4 text-surface-300" />
                <h3 className="text-lg font-bold mb-1">No messages</h3>
                <p className="text-surface-500 text-sm">Inbox is empty.</p>
              </div>
            ) : (
              <div className="divide-y divide-surface-100 dark:divide-surface-800 max-h-[600px] overflow-y-auto">
                {messages.map((msg, i) => (
                  <motion.button
                    key={msg.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    onClick={() => openMessage(msg)}
                    className={`w-full text-left p-4 hover:bg-surface-50 dark:hover:bg-surface-800/30 transition-colors ${
                      selectedMsg?.id === msg.id ? 'bg-primary-50/50 dark:bg-primary-900/10 border-l-2 border-primary-500' : ''
                    } ${msg.status === 'UNREAD' ? 'bg-primary-50/30 dark:bg-primary-900/5' : ''}`}
                  >
                    <div className="flex items-start justify-between mb-1">
                      <p className={`font-medium text-sm ${msg.status === 'UNREAD' ? 'font-bold' : ''}`}>
                        {msg.name}
                      </p>
                      <div className="flex items-center gap-2">
                        {msg.status === 'UNREAD' && (
                          <span className="w-2 h-2 rounded-full bg-primary-500" />
                        )}
                        {msg.status === 'REPLIED' && (
                          <Check className="w-3 h-3 text-emerald-500" />
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-surface-400 mb-1">{msg.email}</p>
                    <p className={`text-sm font-medium ${msg.status === 'UNREAD' ? '' : 'text-surface-600 dark:text-surface-300'}`}>
                      {msg.subject}
                    </p>
                    <p className="text-xs text-surface-400 line-clamp-1 mt-1">{msg.message}</p>
                    <p className="text-xs text-surface-400 mt-2 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {formatDate(msg.createdAt)}
                    </p>
                  </motion.button>
                ))}
              </div>
            )}
          </div>

          {/* Message Detail */}
          <div className="lg:col-span-3">
            {selectedMsg ? (
              <div className="glass-card p-6">
                {/* Header */}
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <h2 className="text-xl font-bold mb-1">{selectedMsg.subject}</h2>
                    <p className="text-sm text-surface-500">
                      From <span className="font-medium text-surface-700 dark:text-surface-200">{selectedMsg.name}</span>
                      <span className="mx-2">·</span>
                      <a href={`mailto:${selectedMsg.email}`} className="text-primary-600 dark:text-primary-400 hover:underline">
                        {selectedMsg.email}
                      </a>
                    </p>
                    <p className="text-xs text-surface-400 mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {formatDate(selectedMsg.createdAt)}
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                    selectedMsg.status === 'UNREAD' ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400' :
                    selectedMsg.status === 'REPLIED' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
                    'bg-surface-100 text-surface-600 dark:bg-surface-800 dark:text-surface-300'
                  }`}>
                    {selectedMsg.status}
                  </span>
                </div>

                {/* Message Body */}
                <div className="p-4 rounded-xl bg-surface-50 dark:bg-surface-800/50 mb-6">
                  <p className="text-surface-700 dark:text-surface-200 leading-relaxed whitespace-pre-wrap">
                    {selectedMsg.message}
                  </p>
                </div>

                {/* Reply */}
                <div>
                  <label className="block text-sm font-semibold mb-2">Reply</label>
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    rows={4}
                    placeholder="Type your reply..."
                    className="w-full px-4 py-3 rounded-xl border border-surface-200 dark:border-surface-700 bg-transparent text-sm focus:border-primary-500 focus:outline-none resize-none"
                  />
                  <div className="flex justify-end mt-3">
                    <button
                      onClick={handleReply}
                      disabled={replying || !replyText.trim()}
                      className="flex items-center gap-2 px-6 py-2.5 rounded-xl gradient-primary text-white font-bold text-sm shadow-lg shadow-primary-500/25 disabled:opacity-50 transition-all"
                    >
                      {replying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      Send Reply
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="glass-card p-6 flex items-center justify-center h-96">
                <div className="text-center">
                  <Mail className="w-12 h-12 mx-auto mb-4 text-surface-300" />
                  <h3 className="text-lg font-bold mb-1">Select a message</h3>
                  <p className="text-surface-500 text-sm">Click a message to view and reply.</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-6">
            <p className="text-sm text-surface-500">Page {page} of {totalPages}</p>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-2 rounded-lg border border-surface-200 dark:border-surface-700 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-2 rounded-lg border border-surface-200 dark:border-surface-700 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
