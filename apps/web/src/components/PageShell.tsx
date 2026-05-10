'use client';
import { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { TopBar } from './TopBar';
import { BottomNav } from './BottomNav';

export function PageShell({
  title = 'AkatsukiX',
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-kite-bg">
      <TopBar title={title} />
      <motion.main
        key={title}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="mx-auto w-full max-w-3xl flex-1 pb-24 pt-3 md:pb-8"
      >
        {children}
      </motion.main>
      <BottomNav />
    </div>
  );
}
