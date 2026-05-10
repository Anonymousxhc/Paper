import { FEATURE_FLAGS, type FeatureFlag } from './flags.js';

export const PLAN_CODES = {
  FREE: 'FREE',
  PRO: 'PRO',
  PREMIUM: 'PREMIUM',
} as const;

export type PlanCode = (typeof PLAN_CODES)[keyof typeof PLAN_CODES];

export interface PlanDefinition {
  code: PlanCode;
  name: string;
  priceMonthlyInr: number;
  priceYearlyInr: number;
  maxVirtualCash: number; // in INR (rupees, not paisa)
  maxWatchlists: number;
  maxSymbolsPerWatchlist: number;
  maxPortfolios: number;
  portfolioResetPerMonth: number; // -1 = unlimited
  flags: FeatureFlag[];
  description: string;
}

/**
 * Default plan configuration.
 * These are seeded into the DB and can be edited by the admin at runtime.
 */
export const DEFAULT_PLANS: Record<PlanCode, PlanDefinition> = {
  FREE: {
    code: 'FREE',
    name: 'Free',
    priceMonthlyInr: 0,
    priceYearlyInr: 0,
    maxVirtualCash: 50_000,
    maxWatchlists: 1,
    maxSymbolsPerWatchlist: 10,
    maxPortfolios: 1,
    portfolioResetPerMonth: 0,
    description: 'Get started with equity and index F&O paper trading.',
    flags: [
      FEATURE_FLAGS.SEGMENT_EQUITY,
      FEATURE_FLAGS.SEGMENT_FNO_INDEX,
      FEATURE_FLAGS.ORDER_MARKET,
      FEATURE_FLAGS.ORDER_LIMIT,
      FEATURE_FLAGS.OPTIONS_CHAIN_BASIC,
    ],
  },
  PRO: {
    code: 'PRO',
    name: 'Pro',
    priceMonthlyInr: 299,
    priceYearlyInr: 2_999,
    maxVirtualCash: 10_00_000, // ₹10 L
    maxWatchlists: 5,
    maxSymbolsPerWatchlist: 50,
    maxPortfolios: 1,
    portfolioResetPerMonth: 1,
    description: 'Full F&O, commodities, advanced orders and journal.',
    flags: [
      FEATURE_FLAGS.SEGMENT_EQUITY,
      FEATURE_FLAGS.SEGMENT_FNO_INDEX,
      FEATURE_FLAGS.SEGMENT_FNO_STOCK,
      FEATURE_FLAGS.SEGMENT_COMMODITIES,
      FEATURE_FLAGS.ORDER_MARKET,
      FEATURE_FLAGS.ORDER_LIMIT,
      FEATURE_FLAGS.ORDER_SL,
      FEATURE_FLAGS.ORDER_BRACKET,
      FEATURE_FLAGS.ORDER_COVER,
      FEATURE_FLAGS.OPTIONS_CHAIN_BASIC,
      FEATURE_FLAGS.OPTIONS_CHAIN_GREEKS,
      FEATURE_FLAGS.MARGIN_CALCULATOR,
      FEATURE_FLAGS.TRADING_JOURNAL,
      FEATURE_FLAGS.EOD_REPORTS,
      FEATURE_FLAGS.LEADERBOARD_PARTICIPATE,
      FEATURE_FLAGS.PORTFOLIO_RESET_SELF,
    ],
  },
  PREMIUM: {
    code: 'PREMIUM',
    name: 'Premium',
    priceMonthlyInr: 799,
    priceYearlyInr: 7_999,
    maxVirtualCash: 1_00_00_000, // ₹1 Cr
    maxWatchlists: 999,
    maxSymbolsPerWatchlist: 999,
    maxPortfolios: 3,
    portfolioResetPerMonth: -1,
    description: 'Everything unlocked — backtesting, analytics, exports.',
    flags: [
      FEATURE_FLAGS.SEGMENT_EQUITY,
      FEATURE_FLAGS.SEGMENT_FNO_INDEX,
      FEATURE_FLAGS.SEGMENT_FNO_STOCK,
      FEATURE_FLAGS.SEGMENT_COMMODITIES,
      FEATURE_FLAGS.ORDER_MARKET,
      FEATURE_FLAGS.ORDER_LIMIT,
      FEATURE_FLAGS.ORDER_SL,
      FEATURE_FLAGS.ORDER_BRACKET,
      FEATURE_FLAGS.ORDER_COVER,
      FEATURE_FLAGS.OPTIONS_CHAIN_BASIC,
      FEATURE_FLAGS.OPTIONS_CHAIN_GREEKS,
      FEATURE_FLAGS.MARGIN_CALCULATOR,
      FEATURE_FLAGS.TRADING_JOURNAL,
      FEATURE_FLAGS.EOD_REPORTS,
      FEATURE_FLAGS.LEADERBOARD_PARTICIPATE,
      FEATURE_FLAGS.PORTFOLIO_RESET_SELF,
      FEATURE_FLAGS.MULTI_PORTFOLIO,
      FEATURE_FLAGS.BACKTESTING_BASIC,
      FEATURE_FLAGS.DATA_EXPORT,
      FEATURE_FLAGS.ADVANCED_ANALYTICS,
      FEATURE_FLAGS.PRIORITY_SUPPORT,
    ],
  },
};

export const PLAN_LIST: PlanDefinition[] = [
  DEFAULT_PLANS.FREE,
  DEFAULT_PLANS.PRO,
  DEFAULT_PLANS.PREMIUM,
];

/** 2-day Pro trial length in days. */
export const PRO_TRIAL_DAYS = 2;
