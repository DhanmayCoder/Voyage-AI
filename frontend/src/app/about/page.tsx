'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { 
  Globe, 
  Sparkles, 
  Compass, 
  ShieldCheck, 
  Zap, 
  Heart, 
  ArrowRight, 
  Github, 
  Mail, 
  MapPin,
  Bot
} from 'lucide-react';

const STATS = [
  { value: '500+', label: 'Global Destinations' },
  { value: '50K+', label: 'Itineraries Created' },
  { value: '4.9/5', label: 'Traveler Satisfaction' },
  { value: '100%', label: 'Real-Time Live Data' },
];

const VALUES = [
  {
    icon: Sparkles,
    title: 'Intelligent Personalization',
    desc: 'Every traveler is unique. Our AI crafts day-by-day itineraries customized to your interests, travel pace, and budget.',
  },
  {
    icon: Zap,
    title: '100% Real-Time Data',
    desc: 'Live weather updates, real-time flight searches, and verified place recommendations — no static or outdated mock data.',
  },
  {
    icon: ShieldCheck,
    title: 'Effortless & Reliable',
    desc: 'From interactive route maps to secure payments and instant PDF exports, everything is designed for smooth journeys.',
  },
  {
    icon: Compass,
    title: 'Curated Exploration',
    desc: 'Discover famous global landmarks alongside authentic local hidden gems across over six continents.',
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen pt-20">
      {/* Hero Section */}
      <section className="relative py-24 sm:py-32 overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1920&q=80"
            alt="Travel background"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 gradient-hero opacity-90" />
        </div>

        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white text-xs sm:text-sm font-medium mb-6">
              <Bot className="w-4 h-4 text-accent-400" />
              <span>Next-Generation AI Travel Assistant</span>
            </div>

            <h1 className="text-4xl sm:text-6xl font-bold text-white font-display tracking-tight mb-6">
              Travel Planning, <span className="text-accent-400">Reinvented</span>
            </h1>

            <p className="text-lg sm:text-xl text-white/80 max-w-2xl mx-auto leading-relaxed">
              VoyageAI combines artificial intelligence with live travel data to turn weeks of chaotic trip planning 
              into seamless, personalized itineraries in seconds.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Story Section */}
      <section className="py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <motion.div 
              initial={{ opacity: 0, x: -20 }} 
              whileInView={{ opacity: 1, x: 0 }} 
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <span className="text-primary-500 font-semibold text-sm uppercase tracking-wider block mb-2">
                Our Story
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold font-heading mb-6 text-surface-900 dark:text-white">
                Why We Built <span className="gradient-text">VoyageAI</span>
              </h2>

              <div className="space-y-4 text-surface-600 dark:text-surface-300 leading-relaxed text-base sm:text-lg">
                <p>
                  Planning a vacation shouldn&apos;t feel like a second job. Too often, travelers spend weeks juggling dozens 
                  of open tabs, outdated travel blogs, confusing flight search engines, and fragmented notes.
                </p>
                <p>
                  VoyageAI was created in 2024 to simplify this entire process into one unified, intelligent workspace. 
                  By bringing together conversational AI, real-time weather, live flight data, and interactive maps, 
                  VoyageAI creates tailored travel itineraries that adapt to your exact style.
                </p>
                <p>
                  Our goal is simple: eliminate the friction of travel preparation so you can focus on what actually 
                  matters — experiencing the world and creating unforgettable memories.
                </p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="relative"
            >
              <div className="relative rounded-3xl overflow-hidden shadow-2xl">
                <img
                  src="https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?w=900&q=80"
                  alt="Travel planning"
                  className="w-full h-[420px] object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              </div>

              {/* Floating Badge */}
              <div className="absolute -bottom-6 -left-6 sm:bottom-6 sm:left-6 glass-card p-4 sm:p-5 shadow-2xl rounded-2xl border border-white/20">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl gradient-primary text-white flex items-center justify-center shadow-lg shadow-primary-500/30">
                    <Heart className="w-6 h-6 fill-white" />
                  </div>
                  <div>
                    <p className="font-bold text-2xl text-surface-900 dark:text-white">50,000+</p>
                    <p className="text-xs text-surface-500 dark:text-surface-400 font-medium">Happy Travelers Worldwide</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Stats Counter */}
      <section className="py-16 bg-surface-100/70 dark:bg-surface-900/60 border-y border-surface-200/60 dark:border-surface-800/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            {STATS.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.4 }}
              >
                <p className="text-3xl sm:text-4xl font-extrabold gradient-text">{stat.value}</p>
                <p className="text-surface-600 dark:text-surface-400 text-sm mt-1 font-medium">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-primary-500 font-semibold text-sm uppercase tracking-wider block mb-2">
              What Sets Us Apart
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold font-heading text-surface-900 dark:text-white">
              Built for the <span className="gradient-text">Modern Explorer</span>
            </h2>
            <p className="text-surface-500 mt-3 text-base">
              The foundational pillars that guide how we build VoyageAI every day.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {VALUES.map((val, i) => (
              <motion.div
                key={val.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.4 }}
                className="glass-card p-6 sm:p-7 rounded-2xl hover:border-primary-500/40 hover:-translate-y-1 transition-all duration-300"
              >
                <div className="w-12 h-12 rounded-xl gradient-primary text-white flex items-center justify-center mb-5 shadow-lg shadow-primary-500/20">
                  <val.icon className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg text-surface-900 dark:text-white mb-2">
                  {val.title}
                </h3>
                <p className="text-surface-500 dark:text-surface-400 text-sm leading-relaxed">
                  {val.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Founder Spotlight */}
      <section className="py-20 bg-surface-100/50 dark:bg-surface-900/50 border-t border-surface-200/60 dark:border-surface-800/60">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-primary-500 font-semibold text-sm uppercase tracking-wider block mb-2">
              Behind the Project
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold font-heading text-surface-900 dark:text-white">
              Meet the <span className="gradient-text">Founder</span>
            </h2>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="glass-card p-8 sm:p-10 rounded-3xl border border-surface-200/80 dark:border-surface-800 shadow-xl"
          >
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-8 text-center sm:text-left">
              {/* Avatar Icon */}
              <div className="flex-shrink-0">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl gradient-primary p-0.5 shadow-xl shadow-primary-500/20">
                  <div className="w-full h-full rounded-[14px] bg-surface-900 flex items-center justify-center text-4xl select-none">
                    👨‍💻
                  </div>
                </div>
              </div>

              {/* Bio Content */}
              <div className="flex-1">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-2xl font-bold font-heading text-surface-900 dark:text-white">
                      Dhanmay Nambiar
                    </h3>
                    <p className="text-primary-500 font-medium text-sm">
                      Founder & Lead Developer
                    </p>
                  </div>

                  <div className="flex items-center justify-center sm:justify-start gap-2 text-xs text-surface-500 dark:text-surface-400">
                    <MapPin className="w-3.5 h-3.5 text-primary-500" />
                    <span>Vadodara, India</span>
                  </div>
                </div>

                <p className="text-surface-600 dark:text-surface-300 text-sm sm:text-base leading-relaxed mb-6">
                  &ldquo;I built VoyageAI to bring simplicity and intelligent automation to how we explore the world. 
                  By uniting full-stack web technologies with real-time AI agents, VoyageAI removes the friction from travel planning, 
                  allowing travelers to spend less time researching and more time enjoying their journeys.&rdquo;
                </p>

                {/* Social / Connect Links */}
                <div className="flex items-center justify-center sm:justify-start gap-3">
                  <a
                    href="https://github.com/DhanmayCoder"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-200/80 dark:bg-surface-800 hover:bg-surface-900 hover:text-white dark:hover:bg-primary-600 text-surface-700 dark:text-surface-200 text-xs font-semibold transition-all"
                  >
                    <Github className="w-4 h-4" />
                    <span>GitHub Profile</span>
                  </a>

                  <a
                    href="mailto:dhanmaynr7@gmail.com"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-200/80 dark:bg-surface-800 hover:bg-surface-900 hover:text-white dark:hover:bg-primary-600 text-surface-700 dark:text-surface-200 text-xs font-semibold transition-all"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Get in Touch</span>
                  </a>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Call to Action (CTA) */}
      <section className="py-20 relative overflow-hidden">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="glass-card p-10 sm:p-14 rounded-3xl border border-primary-500/20 relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-primary-500/10 via-transparent to-accent-500/10 pointer-events-none" />

            <h2 className="text-3xl sm:text-4xl font-bold font-heading text-surface-900 dark:text-white mb-4">
              Ready to Plan Your Next Adventure?
            </h2>
            <p className="text-surface-600 dark:text-surface-300 max-w-xl mx-auto mb-8 text-base">
              Experience personalized itineraries, real-time weather forecasts, and smart recommendations created just for you.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/planner"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl gradient-primary text-white font-semibold shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 hover:scale-[1.02] transition-all"
              >
                <span>Try AI Trip Planner</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/destinations"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-surface-200/80 dark:bg-surface-800 hover:bg-surface-300 dark:hover:bg-surface-700 text-surface-800 dark:text-white font-semibold transition-all"
              >
                <span>Explore Destinations</span>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}