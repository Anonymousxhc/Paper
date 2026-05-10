/**
 * AkatsukiX Telegram bot.
 *
 * Responsibilities:
 *   - /start : reply to the user with their numeric Telegram user ID so they
 *             can paste it into the signup form on the web app.
 *   - /help  : list commands.
 *   - /id    : same as /start but can be called again later.
 *   - Fastify HTTP listener on BOT_PORT exposes `/internal/send` so the API
 *     (apps/api) can push messages to any user (OTPs, notifications, admin
 *     announcements). Guarded by BOT_INTERNAL_SECRET.
 */
import { Bot } from 'grammy';
import Fastify from 'fastify';

const token = process.env.TELEGRAM_BOT_TOKEN;
const port = Number(process.env.BOT_PORT ?? 4100);
const internalSecret = process.env.BOT_INTERNAL_SECRET ?? '';

if (!token) {
  console.warn(
    '[bot] TELEGRAM_BOT_TOKEN not set. Bot will expose /internal/send but will not connect to Telegram.',
  );
}

const bot = token ? new Bot(token) : null;

if (bot) {
  bot.command('start', async (ctx) => {
    const id = ctx.from?.id;
    const first = ctx.from?.first_name ?? 'there';
    if (!id) return;
    await ctx.reply(
      `Hi ${first}!\n\nWelcome to AkatsukiX.\n\nYour Telegram user ID is:\n<code>${id}</code>\n\nCopy it and paste it into the signup form on the AkatsukiX website. After signup, we will send you a 6-digit OTP here to verify your account.`,
      { parse_mode: 'HTML' },
    );
  });

  bot.command('id', async (ctx) => {
    const id = ctx.from?.id;
    if (!id) return;
    await ctx.reply(`Your Telegram user ID: <code>${id}</code>`, { parse_mode: 'HTML' });
  });

  bot.command('help', async (ctx) => {
    await ctx.reply(
      [
        'AkatsukiX Bot commands:',
        '/start - Get your Telegram user ID for signup',
        '/id    - Show your Telegram user ID again',
        '/help  - Show this help',
        '',
        'You will also receive OTPs, password-reset codes, order fills and',
        'announcements here.',
      ].join('\n'),
    );
  });

  bot.on('message', async (ctx) => {
    // Fallback for plain messages — respond with the ID so users never get lost.
    const id = ctx.from?.id;
    if (!id) return;
    if (!ctx.message.text?.startsWith('/')) {
      await ctx.reply(
        `Hi! Your Telegram user ID is:\n<code>${id}</code>\n\nSend /help for commands.`,
        { parse_mode: 'HTML' },
      );
    }
  });

  bot.catch((err) => {
    console.error('[bot] grammY error:', err);
  });

  void bot.start({
    onStart: (me) => console.log(`[bot] Connected as @${me.username}`),
  });
}

const app = Fastify({ logger: false });

app.get('/health', () => ({ ok: true, service: 'akatsukix-bot', ts: Date.now() }));

app.post<{ Body: { chatId: string | number; text: string; parseMode?: 'HTML' | 'Markdown' } }>(
  '/internal/send',
  async (req, reply) => {
    const secret = req.headers['x-internal-secret'];
    if (!internalSecret || secret !== internalSecret) {
      reply.code(401);
      return { error: 'unauthorized' };
    }
    if (!bot) {
      reply.code(503);
      return { error: 'bot-not-configured' };
    }
    const { chatId, text, parseMode } = req.body;
    try {
      await bot.api.sendMessage(chatId, text, parseMode ? { parse_mode: parseMode } : undefined);
      return { ok: true };
    } catch (err) {
      reply.code(500);
      return { error: String(err) };
    }
  },
);

app.listen({ port, host: '0.0.0.0' }).then(() => {
  console.log(`[bot] HTTP listener ready on :${port}`);
});
