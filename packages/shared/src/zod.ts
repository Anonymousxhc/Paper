import { z } from 'zod';

export const signupSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().toLowerCase(),
  password: z.string().min(8).max(128),
  telegramUserId: z
    .string()
    .regex(/^\d{5,15}$/u, 'Telegram user ID should be a 5-15 digit number')
    .optional()
    .or(z.literal('').transform(() => undefined)),
});
export type SignupInput = z.infer<typeof signupSchema>;

export const loginSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const verifyOtpSchema = z.object({
  telegramUserId: z.string().regex(/^\d{5,15}$/u),
  code: z.string().regex(/^\d{6}$/u),
});
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;

export const linkTelegramSchema = z.object({
  telegramUserId: z.string().regex(/^\d{5,15}$/u),
});

export const placeOrderSchema = z.object({
  symbol: z.string().min(1),
  exchange: z.enum(['NSE', 'BSE', 'NFO', 'MCX']),
  segment: z.enum(['EQ', 'FNO', 'MCX']),
  side: z.enum(['BUY', 'SELL']),
  type: z.enum(['MARKET', 'LIMIT', 'SL', 'SL_M']),
  product: z.enum(['CNC', 'MIS', 'NRML']),
  variety: z.enum(['REGULAR', 'BRACKET', 'COVER']).default('REGULAR'),
  quantity: z.number().int().positive(),
  price: z.number().nonnegative().optional(),
  triggerPrice: z.number().nonnegative().optional(),
  stopLoss: z.number().nonnegative().optional(),
  target: z.number().nonnegative().optional(),
  portfolioId: z.string().cuid().optional(),
});
export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;

export const watchlistCreateSchema = z.object({
  name: z.string().min(1).max(40),
});
export const watchlistItemSchema = z.object({
  symbol: z.string().min(1),
  exchange: z.enum(['NSE', 'BSE', 'NFO', 'MCX']),
});

export const adminUpdateUserSchema = z.object({
  status: z.enum(['PENDING', 'ACTIVE', 'REJECTED', 'SUSPENDED', 'BANNED']).optional(),
  planCode: z.enum(['FREE', 'PRO', 'PREMIUM']).optional(),
  virtualCash: z.number().nonnegative().optional(),
  note: z.string().max(500).optional(),
});

export const adminFlagOverrideSchema = z.object({
  userIds: z.array(z.string().cuid()).min(1).max(10000),
  flag: z.string(),
  enabled: z.boolean(),
  expiresAt: z.coerce.date().optional(),
});

export const adminBroadcastSchema = z.object({
  title: z.string().min(1).max(120),
  body: z.string().min(1).max(2000),
  sendTelegram: z.boolean().default(true),
  showInApp: z.boolean().default(true),
});
