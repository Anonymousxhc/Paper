/**
 * Feature flags.
 * Every capability a user may be granted is a flag here.
 * A user's effective flag set = (plan defaults) merged with (admin overrides).
 * Admin overrides always win.
 */
export const FEATURE_FLAGS = {
  SEGMENT_EQUITY: 'SEGMENT_EQUITY',
  SEGMENT_FNO_INDEX: 'SEGMENT_FNO_INDEX', // NIFTY / BANKNIFTY only
  SEGMENT_FNO_STOCK: 'SEGMENT_FNO_STOCK',
  SEGMENT_COMMODITIES: 'SEGMENT_COMMODITIES',

  ORDER_MARKET: 'ORDER_MARKET',
  ORDER_LIMIT: 'ORDER_LIMIT',
  ORDER_SL: 'ORDER_SL',
  ORDER_BRACKET: 'ORDER_BRACKET',
  ORDER_COVER: 'ORDER_COVER',

  OPTIONS_CHAIN_BASIC: 'OPTIONS_CHAIN_BASIC',
  OPTIONS_CHAIN_GREEKS: 'OPTIONS_CHAIN_GREEKS',

  MARGIN_CALCULATOR: 'MARGIN_CALCULATOR',
  TRADING_JOURNAL: 'TRADING_JOURNAL',
  EOD_REPORTS: 'EOD_REPORTS',
  LEADERBOARD_PARTICIPATE: 'LEADERBOARD_PARTICIPATE',
  PORTFOLIO_RESET_SELF: 'PORTFOLIO_RESET_SELF',
  MULTI_PORTFOLIO: 'MULTI_PORTFOLIO',
  BACKTESTING_BASIC: 'BACKTESTING_BASIC',
  DATA_EXPORT: 'DATA_EXPORT',
  ADVANCED_ANALYTICS: 'ADVANCED_ANALYTICS',
  PRIORITY_SUPPORT: 'PRIORITY_SUPPORT',
} as const;

export type FeatureFlag = (typeof FEATURE_FLAGS)[keyof typeof FEATURE_FLAGS];

export const ALL_FEATURE_FLAGS: FeatureFlag[] = Object.values(FEATURE_FLAGS);

export const FEATURE_FLAG_LABELS: Record<FeatureFlag, string> = {
  SEGMENT_EQUITY: 'Equity trading',
  SEGMENT_FNO_INDEX: 'F&O — index (NIFTY / BANKNIFTY)',
  SEGMENT_FNO_STOCK: 'F&O — stock derivatives',
  SEGMENT_COMMODITIES: 'Commodities (MCX)',
  ORDER_MARKET: 'Market orders',
  ORDER_LIMIT: 'Limit orders',
  ORDER_SL: 'Stop-loss (SL / SL-M) orders',
  ORDER_BRACKET: 'Bracket orders',
  ORDER_COVER: 'Cover orders',
  OPTIONS_CHAIN_BASIC: 'Options chain (basic)',
  OPTIONS_CHAIN_GREEKS: 'Options chain with Greeks',
  MARGIN_CALCULATOR: 'Margin calculator',
  TRADING_JOURNAL: 'Trading journal',
  EOD_REPORTS: 'End-of-day reports',
  LEADERBOARD_PARTICIPATE: 'Participate on leaderboard',
  PORTFOLIO_RESET_SELF: 'Reset own portfolio',
  MULTI_PORTFOLIO: 'Multiple paper portfolios',
  BACKTESTING_BASIC: 'Basic strategy backtesting',
  DATA_EXPORT: 'Export data (CSV / XLSX)',
  ADVANCED_ANALYTICS: 'Advanced analytics (Sharpe, drawdown, etc.)',
  PRIORITY_SUPPORT: 'Priority support',
};
