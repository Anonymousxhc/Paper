/* eslint-disable no-console */
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';
import { DEFAULT_PLANS, PLAN_CODES } from '@akatsukix/shared';

const prisma = new PrismaClient();

async function seedPlans() {
  for (const code of Object.values(PLAN_CODES)) {
    const def = DEFAULT_PLANS[code];
    await prisma.plan.upsert({
      where: { code },
      create: {
        code,
        name: def.name,
        priceMonthlyInr: def.priceMonthlyInr,
        priceYearlyInr: def.priceYearlyInr,
        maxVirtualCash: def.maxVirtualCash,
        maxWatchlists: def.maxWatchlists,
        maxSymbolsPerWatchlist: def.maxSymbolsPerWatchlist,
        maxPortfolios: def.maxPortfolios,
        portfolioResetPerMonth: def.portfolioResetPerMonth,
        description: def.description,
        flags: def.flags,
      },
      update: {
        name: def.name,
        priceMonthlyInr: def.priceMonthlyInr,
        priceYearlyInr: def.priceYearlyInr,
        maxVirtualCash: def.maxVirtualCash,
        maxWatchlists: def.maxWatchlists,
        maxSymbolsPerWatchlist: def.maxSymbolsPerWatchlist,
        maxPortfolios: def.maxPortfolios,
        portfolioResetPerMonth: def.portfolioResetPerMonth,
        description: def.description,
        flags: def.flags,
      },
    });
  }
  console.log('Plans seeded.');
}

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL ?? 'admin@akatsukix.local';
  const password = process.env.ADMIN_PASSWORD ?? 'ChangeMe!123';
  const name = process.env.ADMIN_NAME ?? 'Super Admin';
  const premium = await prisma.plan.findUnique({ where: { code: PLAN_CODES.PREMIUM } });
  if (!premium) throw new Error('PREMIUM plan missing — seed plans first.');

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Admin ${email} already exists.`);
    return;
  }

  const passwordHash = await argon2.hash(password);
  const admin = await prisma.user.create({
    data: {
      email,
      name,
      passwordHash,
      role: 'SUPER_ADMIN',
      status: 'ACTIVE',
      planId: premium.id,
      approvedAt: new Date(),
    },
  });
  await prisma.portfolio.create({
    data: {
      userId: admin.id,
      cashBalance: premium.maxVirtualCash,
      startingCash: premium.maxVirtualCash,
      isDefault: true,
    },
  });
  console.log(`\n=== Admin created ===`);
  console.log(`Email:    ${email}`);
  console.log(`Password: ${password}`);
  console.log(`======================\n`);
}

async function seedSymbols() {
  // Minimal universe for local testing. In production an admin-run job pulls
  // the full NSE / NFO / MCX master from Fyers.
  const samples = [
    { fyersSymbol: 'NSE:RELIANCE-EQ', tradingSymbol: 'RELIANCE', name: 'Reliance Industries', exchange: 'NSE', segment: 'EQ', instrumentType: 'EQ', lotSize: 1 },
    { fyersSymbol: 'NSE:TCS-EQ', tradingSymbol: 'TCS', name: 'Tata Consultancy Services', exchange: 'NSE', segment: 'EQ', instrumentType: 'EQ', lotSize: 1 },
    { fyersSymbol: 'NSE:HDFCBANK-EQ', tradingSymbol: 'HDFCBANK', name: 'HDFC Bank', exchange: 'NSE', segment: 'EQ', instrumentType: 'EQ', lotSize: 1 },
    { fyersSymbol: 'NSE:INFY-EQ', tradingSymbol: 'INFY', name: 'Infosys', exchange: 'NSE', segment: 'EQ', instrumentType: 'EQ', lotSize: 1 },
    { fyersSymbol: 'NSE:ICICIBANK-EQ', tradingSymbol: 'ICICIBANK', name: 'ICICI Bank', exchange: 'NSE', segment: 'EQ', instrumentType: 'EQ', lotSize: 1 },
    { fyersSymbol: 'NSE:SBIN-EQ', tradingSymbol: 'SBIN', name: 'State Bank of India', exchange: 'NSE', segment: 'EQ', instrumentType: 'EQ', lotSize: 1 },
    { fyersSymbol: 'NSE:NIFTY50-INDEX', tradingSymbol: 'NIFTY 50', name: 'NIFTY 50', exchange: 'NSE', segment: 'EQ', instrumentType: 'INDEX', lotSize: 1 },
    { fyersSymbol: 'NSE:NIFTYBANK-INDEX', tradingSymbol: 'NIFTY BANK', name: 'NIFTY BANK', exchange: 'NSE', segment: 'EQ', instrumentType: 'INDEX', lotSize: 1 },
    { fyersSymbol: 'MCX:CRUDEOIL25DECFUT', tradingSymbol: 'CRUDEOIL25DECFUT', name: 'Crude Oil Dec 2025 Futures', exchange: 'MCX', segment: 'MCX', instrumentType: 'FUT', lotSize: 100, underlying: 'CRUDEOIL' },
    { fyersSymbol: 'MCX:GOLD25DECFUT', tradingSymbol: 'GOLD25DECFUT', name: 'Gold Dec 2025 Futures', exchange: 'MCX', segment: 'MCX', instrumentType: 'FUT', lotSize: 100, underlying: 'GOLD' },
  ] as const;

  for (const s of samples) {
    await prisma.symbol.upsert({
      where: { fyersSymbol: s.fyersSymbol },
      create: {
        fyersSymbol: s.fyersSymbol,
        tradingSymbol: s.tradingSymbol,
        name: s.name,
        exchange: s.exchange as 'NSE' | 'BSE' | 'NFO' | 'MCX',
        segment: s.segment as 'EQ' | 'FNO' | 'MCX',
        instrumentType: s.instrumentType,
        lotSize: s.lotSize,
        underlying: 'underlying' in s ? s.underlying : undefined,
      },
      update: {},
    });
  }
  console.log(`${samples.length} sample symbols seeded.`);
}

async function main() {
  await seedPlans();
  await seedAdmin();
  await seedSymbols();
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
