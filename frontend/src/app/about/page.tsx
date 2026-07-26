'use client';

import { motion } from 'framer-motion';
import { MapPin, Heart, Users, Award, Globe, Shield, Headphones, Sparkles } from 'lucide-react';

const VALUES = [
  { icon: Globe, title: 'Global Discovery', desc: 'Connecting travelers with 500+ destinations across every continent.' },
  { icon: Sparkles, title: 'AI Innovation', desc: 'Cutting-edge AI technology for personalized travel recommendations.' },
  { icon: Shield, title: 'Trust & Safety', desc: 'Secure payments, verified partners, and 24/7 traveler protection.' },
  { icon: Headphones, title: '24/7 Support', desc: 'Round-the-clock customer service for peace of mind on every journey.' },
];

const STATS = [
  { value: '500+', label: 'Destinations' },
  { value: '50K+', label: 'Happy Travelers' },
  { value: '4.9', label: 'Average Rating' },
  { value: '200+', label: 'Expert Guides' },
];

const TEAM = [
  { name: 'Priya Sharma', role: 'CEO & Founder', avatar: '👩‍💼' },
  { name: 'Arjun Patel', role: 'CTO', avatar: '👨‍💻' },
  { name: 'Maya Chen', role: 'Head of Design', avatar: '👩‍🎨' },
  { name: 'Raj Kumar', role: 'Lead Developer', avatar: '👨‍🔬' },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen pt-20">
      {/* Hero */}
      <section className="relative py-24 overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1920&q=80"
            alt="Travel"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 gradient-hero opacity-90" />
        </div>
        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-4xl sm:text-6xl font-bold text-white font-display mb-6">
              About <span className="text-accent-400">VoyageAI</span>
            </h1>
            <p className="text-lg text-white/70 max-w-2xl mx-auto">
              We&apos;re on a mission to make travel planning effortless through the power of artificial intelligence. 
              Every journey should be as unique as the traveler.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Story */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
              <h2 className="text-3xl font-bold font-heading mb-6">
                Our <span className="gradient-text">Story</span>
              </h2>
              <div className="space-y-4 text-surface-600 dark:text-surface-300">
                <p>
                  VoyageAI was born from a simple frustration — planning a trip shouldn&apos;t take longer than enjoying it. 
                  In 2024, our founding team set out to build the world&apos;s smartest travel planning platform.
                </p>
                <p>
                  By combining cutting-edge AI with deep travel expertise, we&apos;ve created a platform that understands your 
                  preferences and crafts personalized itineraries in seconds — not hours.
                </p>
                <p>
                  Today, VoyageAI serves over 50,000 travelers worldwide, helping them discover hidden gems, find the best 
                  flights, and create memories that last a lifetime.
                </p>
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="relative"
            >
              <img
                src="https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?w=800&q=80"
                alt="Travel planning"
                className="rounded-2xl shadow-2xl"
              />
              <div className="absolute -bottom-6 -left-6 glass-card p-4 shadow-xl">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl gradient-primary text-white flex items-center justify-center">
                    <Heart className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-bold text-2xl">50,000+</p>
                    <p className="text-xs text-surface-400">Happy Travelers</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 bg-surface-100/50 dark:bg-surface-900/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {STATS.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="text-center"
              >
                <p className="text-4xl font-bold gradient-text">{stat.value}</p>
                <p className="text-surface-500 mt-1">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold font-heading">Our <span className="gradient-text">Values</span></h2>
            <p className="text-surface-500 mt-3">What drives us to build the future of travel.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {VALUES.map((value, i) => (
              <motion.div
                key={value.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="glass-card p-6 text-center"
              >
                <div className="w-14 h-14 rounded-2xl gradient-primary text-white flex items-center justify-center mx-auto mb-4">
                  <value.icon className="w-7 h-7" />
                </div>
                <h3 className="font-bold text-lg mb-2">{value.title}</h3>
                <p className="text-surface-500 text-sm">{value.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="py-20 bg-surface-100/50 dark:bg-surface-900/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold font-heading">Meet Our <span className="gradient-text">Team</span></h2>
            <p className="text-surface-500 mt-3">The passionate people behind VoyageAI.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {TEAM.map((member, i) => (
              <motion.div
                key={member.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="glass-card p-6 text-center group"
              >
                <div className="text-5xl mb-4">{member.avatar}</div>
                <h3 className="font-bold">{member.name}</h3>
                <p className="text-sm text-surface-400">{member.role}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
