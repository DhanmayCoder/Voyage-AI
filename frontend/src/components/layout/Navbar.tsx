'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { LogIn, Menu, X, Sun, Moon, Search, User, LogOut, LayoutDashboard, Settings, Sparkles } from 'lucide-react';
import { NAV_LINKS } from '@/lib/constants';
import { useAuthStore } from '@/stores/authStore';
import { CurrencySelector } from './CurrencySelector';
import { useThemeStore } from '@/stores/themeStore';
import { cn, getInitials } from '@/lib/utils';

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const pathname = usePathname();
  const { user, isAuthenticated, logout } = useAuthStore();
  const { resolvedTheme, toggleTheme } = useThemeStore();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileOpen(false);
    setIsProfileOpen(false);
  }, [pathname]);

  const isHomePage = pathname === '/';
  const navBg = isScrolled || !isHomePage;

  return (
    <>
      <nav
        className={cn(
          'fixed top-0 left-0 right-0 z-50 transition-all duration-500',
          navBg
            ? 'glass shadow-lg shadow-black/5 dark:shadow-black/20'
            : 'bg-transparent'
        )}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between lg:h-20">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 group">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl gradient-primary text-white font-bold text-lg shadow-lg shadow-primary-500/30 group-hover:shadow-primary-500/50 transition-shadow">
                V
              </div>
              <span className={cn(
                'text-xl font-bold font-heading tracking-tight transition-colors',
                navBg ? 'text-surface-900 dark:text-white' : (isHomePage ? 'text-white' : 'text-surface-900 dark:text-white')
              )}>
                Voyage<span className="gradient-text">AI</span>
              </span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center gap-1">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'relative px-4 py-2 text-sm font-medium rounded-xl transition-all duration-300',
                    pathname === link.href
                      ? 'text-primary-600 dark:text-primary-400'
                      : navBg
                        ? 'text-surface-600 hover:text-surface-900 dark:text-surface-300 dark:hover:text-white'
                        : isHomePage
                          ? 'text-white/80 hover:text-white'
                          : 'text-surface-600 hover:text-surface-900 dark:text-surface-300 dark:hover:text-white',
                    link.highlight && 'flex items-center gap-1'
                  )}
                >
                  {link.highlight && <Sparkles className="w-3.5 h-3.5" />}
                  {link.label}
                  {pathname === link.href && (
                    <motion.div
                      layoutId="nav-indicator"
                      className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full gradient-primary"
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    />
                  )}
                </Link>
              ))}
            </div>

            {/* Right Side */}
            <div className="flex items-center gap-2">
              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className={cn(
                  'p-2.5 rounded-xl transition-all duration-300 hover:scale-105',
                  navBg
                    ? 'text-surface-600 hover:bg-surface-100 dark:text-surface-300 dark:hover:bg-surface-800'
                    : isHomePage
                      ? 'text-white/80 hover:text-white hover:bg-white/10'
                      : 'text-surface-600 hover:bg-surface-100 dark:text-surface-300 dark:hover:bg-surface-800'
                )}
                aria-label="Toggle theme"
              >
                {resolvedTheme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

              {/* Auth Buttons */}
              {isAuthenticated && user ? (
                <div className="relative">
                  <button
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                    className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
                  >
                    {user.avatar ? (
                      <img
                        src={user.avatar}
                        alt={user.name}
                        className="w-8 h-8 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-lg gradient-primary text-white flex items-center justify-center text-xs font-bold">
                        {getInitials(user.name)}
                      </div>
                    )}
                  </button>

                  <AnimatePresence>
                    {isProfileOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 top-full mt-2 w-64 glass-card p-2 shadow-xl"
                      >
                        <div className="px-3 py-2.5 border-b border-surface-200 dark:border-surface-800 mb-1">
                          <p className="font-semibold text-sm">{user.name}</p>
                          <p className="text-xs text-surface-500">{user.email}</p>
                        </div>

                        <Link
                          href="/dashboard"
                          className="flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
                        >
                          <LayoutDashboard className="w-4 h-4" />
                          Dashboard
                        </Link>
                        <Link
                          href="/dashboard/profile"
                          className="flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
                        >
                          <User className="w-4 h-4" />
                          Profile
                        </Link>
                        {user.role === 'ADMIN' && (
                          <Link
                            href="/admin"
                            className="flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors text-accent-600"
                          >
                            <Sparkles className="w-4 h-4" />
                            Admin Panel
                          </Link>
                        )}
                        <hr className="my-1 border-surface-200 dark:border-surface-800" />
                        <button
                          onClick={() => { logout(); setIsProfileOpen(false); }}
                          className="flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-600 w-full transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          Sign Out
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="hidden sm:flex items-center gap-2">
                  <Link
                    href="/auth/login"
                    className={cn(
                      'px-4 py-2 text-sm font-medium rounded-xl transition-all duration-300',
                      navBg
                        ? 'text-surface-700 hover:bg-surface-100 dark:text-surface-200 dark:hover:bg-surface-800'
                        : isHomePage
                          ? 'text-white/90 hover:text-white hover:bg-white/10'
                          : 'text-surface-700 hover:bg-surface-100 dark:text-surface-200 dark:hover:bg-surface-800'
                    )}
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/auth/register"
                    className="px-4 py-2 text-sm font-bold rounded-xl gradient-primary text-white shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 hover:scale-105 transition-all duration-300"
                  >
                    Get Started
                  </Link>
                </div>
              )}

              {/* Mobile Menu Button */}
              <button
                onClick={() => setIsMobileOpen(!isMobileOpen)}
                className={cn(
                  'lg:hidden p-2.5 rounded-xl transition-colors',
                  navBg
                    ? 'text-surface-700 dark:text-surface-200'
                    : isHomePage
                      ? 'text-white'
                      : 'text-surface-700 dark:text-surface-200'
                )}
                aria-label="Toggle menu"
              >
                {isMobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 lg:hidden"
          >
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsMobileOpen(false)} />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="absolute right-0 top-0 bottom-0 w-80 bg-surface-50 dark:bg-surface-950 p-6 pt-20 shadow-2xl"
            >
              <div className="flex flex-col gap-2">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      'px-4 py-3 rounded-xl text-base font-medium transition-colors flex items-center gap-2',
                      pathname === link.href
                        ? 'gradient-primary text-white'
                        : 'text-surface-700 dark:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-800'
                    )}
                  >
                    {link.highlight && <Sparkles className="w-4 h-4" />}
                    {link.label}
                  </Link>
                ))}
              </div>

              {!isAuthenticated && (
                <div className="mt-6 flex flex-col gap-2">
                  <Link href="/auth/login" className="px-4 py-3 text-center rounded-xl border border-surface-200 dark:border-surface-700 font-medium">
                    Sign In
                  </Link>
                  <Link href="/auth/register" className="px-4 py-3 text-center rounded-xl gradient-primary text-white font-bold shadow-lg">
                    Get Started
                  </Link>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
