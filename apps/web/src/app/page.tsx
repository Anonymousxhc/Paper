'use client';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Button } from '@/components/Button';
import { ArrowRight, LineChart, Lock, Zap, Award } from 'lucide-react';

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-kite-blue-soft/40 to-white">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <span className="text-lg font-bold tracking-tight text-kite-blue">AkatsukiX</span>
        <nav className="flex items-center gap-2">
          <Link href="/login">
            <Button variant="ghost" size="sm">
              Log in
            </Button>
          </Link>
          <Link href="/signup">
            <Button size="sm">Sign up</Button>
          </Link>
        </nav>
      </header>

      <section className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-5 py-10 text-center md:py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <span className="inline-flex items-center gap-1 rounded-full bg-kite-blue-soft px-3 py-1 text-xs font-medium text-kite-blue">
            <Zap size={12} /> Live Indian markets · Paper trading
          </span>
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.05 }}
          className="max-w-2xl text-3xl font-bold tracking-tight md:text-5xl"
        >
          Practice trading like a pro — without risking a rupee.
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="max-w-xl text-kite-muted md:text-lg"
        >
          Equity, F&amp;O and commodities with live tick-by-tick prices from Fyers. Real strategies,
          virtual cash, zero risk.
        </motion.p>
        <div className="flex items-center gap-3 pt-2">
          <Link href="/signup">
            <Button size="lg">
              Get started <ArrowRight size={18} />
            </Button>
          </Link>
          <Link href="/login">
            <Button variant="outline" size="lg">
              I have an account
            </Button>
          </Link>
        </div>

        <div className="grid w-full max-w-4xl grid-cols-1 gap-4 pt-12 md:grid-cols-3">
          {[
            { icon: LineChart, title: 'Live market data', body: 'Ticks from NSE, NFO and MCX via Fyers.' },
            { icon: Lock, title: 'Telegram OTP', body: 'Optional 2-step verification via Telegram.' },
            { icon: Award, title: 'Leaderboards', body: 'Compete with the community on returns.' },
          ].map((f) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="rounded-xl border border-kite-border bg-white p-5 text-left shadow-card"
            >
              <f.icon className="mb-3 text-kite-blue" />
              <h3 className="mb-1 font-semibold">{f.title}</h3>
              <p className="text-sm text-kite-muted">{f.body}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}
