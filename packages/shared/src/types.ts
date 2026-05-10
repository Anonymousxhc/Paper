/**
 * Domain enums shared between API and frontend.
 * These must stay in sync with the Prisma schema.
 */

export const UserStatus = {
  PENDING: 'PENDING',
  ACTIVE: 'ACTIVE',
  REJECTED: 'REJECTED',
  SUSPENDED: 'SUSPENDED',
  BANNED: 'BANNED',
} as const;
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export const UserRole = {
  USER: 'USER',
  ADMIN: 'ADMIN',
  SUPER_ADMIN: 'SUPER_ADMIN',
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const Segment = {
  EQ: 'EQ', // NSE / BSE cash
  FNO: 'FNO', // NFO derivatives
  MCX: 'MCX', // Commodities
} as const;
export type Segment = (typeof Segment)[keyof typeof Segment];

export const Exchange = {
  NSE: 'NSE',
  BSE: 'BSE',
  NFO: 'NFO',
  MCX: 'MCX',
} as const;
export type Exchange = (typeof Exchange)[keyof typeof Exchange];

export const OrderSide = {
  BUY: 'BUY',
  SELL: 'SELL',
} as const;
export type OrderSide = (typeof OrderSide)[keyof typeof OrderSide];

export const OrderType = {
  MARKET: 'MARKET',
  LIMIT: 'LIMIT',
  SL: 'SL', // stop-loss limit
  SL_M: 'SL_M', // stop-loss market
} as const;
export type OrderType = (typeof OrderType)[keyof typeof OrderType];

export const ProductType = {
  CNC: 'CNC', // delivery (equity)
  MIS: 'MIS', // intraday
  NRML: 'NRML', // F&O / commodities overnight
} as const;
export type ProductType = (typeof ProductType)[keyof typeof ProductType];

export const OrderStatus = {
  PENDING: 'PENDING',
  OPEN: 'OPEN',
  PARTIAL: 'PARTIAL',
  FILLED: 'FILLED',
  CANCELLED: 'CANCELLED',
  REJECTED: 'REJECTED',
  EXPIRED: 'EXPIRED',
} as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

export const OrderVariety = {
  REGULAR: 'REGULAR',
  BRACKET: 'BRACKET',
  COVER: 'COVER',
} as const;
export type OrderVariety = (typeof OrderVariety)[keyof typeof OrderVariety];

/** Live tick payload published to Redis and Socket.IO. */
export interface Tick {
  symbol: string; // Fyers symbol, e.g. "NSE:RELIANCE-EQ"
  ltp: number;
  ch: number;
  chp: number; // change %
  vol?: number;
  bid?: number;
  ask?: number;
  ts: number; // epoch ms
}

export interface JwtPayload {
  sub: string; // user id
  email: string;
  role: UserRole;
}
