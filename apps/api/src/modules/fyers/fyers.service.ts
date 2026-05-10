import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { createHash } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Thin client for Fyers API v3.
 *
 * The admin saves the OAuth access token via the admin panel
 * (POST /admin/fyers/token). All REST calls read from DB.
 *
 * Endpoints used:
 *   - /data/quotes    : snapshot LTP
 *   - /data/history   : historical candles
 *   - /data/symbols   : symbol master (loaded nightly)
 */
@Injectable()
export class FyersService {
  private readonly logger = new Logger(FyersService.name);
  private readonly baseUrl = 'https://api-t1.fyers.in/data';

  constructor(private readonly prisma: PrismaService) {}

  private async auth(): Promise<{ appId: string; accessToken: string }> {
    const creds = await this.prisma.fyersCredential.findUnique({ where: { id: 1 } });
    if (!creds || !creds.accessToken) {
      throw new Error('Fyers access token not configured. Admin must authenticate first.');
    }
    return { appId: creds.appId, accessToken: creds.accessToken };
  }

  async quote(fyersSymbol: string) {
    const { appId, accessToken } = await this.auth();
    const res = await axios.get(`${this.baseUrl}/quotes`, {
      params: { symbols: fyersSymbol },
      headers: { Authorization: `${appId}:${accessToken}` },
      timeout: 8000,
    });
    return res.data;
  }

  async history(fyersSymbol: string, resolution: string, from?: string, to?: string) {
    const { appId, accessToken } = await this.auth();
    const now = Math.floor(Date.now() / 1000);
    const res = await axios.get(`${this.baseUrl}/history`, {
      params: {
        symbol: fyersSymbol,
        resolution,
        date_format: '0',
        range_from: from ?? String(now - 60 * 24 * 60 * 60),
        range_to: to ?? String(now),
        cont_flag: '1',
      },
      headers: { Authorization: `${appId}:${accessToken}` },
      timeout: 15000,
    });
    return res.data;
  }

  /** Builds the OAuth authorization URL the admin visits. */
  authUrl(): string {
    const appId = process.env.FYERS_APP_ID ?? '';
    const redirect = process.env.FYERS_REDIRECT_URI ?? '';
    const state = Math.random().toString(36).slice(2);
    return `https://api-t1.fyers.in/api/v3/generate-authcode?client_id=${encodeURIComponent(appId)}&redirect_uri=${encodeURIComponent(redirect)}&response_type=code&state=${state}`;
  }

  /** Exchange auth_code for an access token. */
  async exchangeAuthCode(authCode: string): Promise<void> {
    const appId = process.env.FYERS_APP_ID ?? '';
    const secret = process.env.FYERS_SECRET_ID ?? '';
    const appIdHash = createHash('sha256').update(`${appId}:${secret}`).digest('hex');
    const res = await axios.post(
      `https://api-t1.fyers.in/api/v3/validate-authcode`,
      { grant_type: 'authorization_code', appIdHash, code: authCode },
      { timeout: 15000 },
    );
    const data = res.data as { access_token?: string; refresh_token?: string; expires_in?: number };
    if (!data.access_token) throw new Error('Fyers did not return an access token');

    await this.prisma.fyersCredential.upsert({
      where: { id: 1 },
      create: {
        id: 1,
        appId,
        secretId: secret,
        redirectUri: process.env.FYERS_REDIRECT_URI ?? '',
        accessToken: data.access_token,
        refreshToken: data.refresh_token ?? null,
        tokenExpiresAt: data.expires_in
          ? new Date(Date.now() + data.expires_in * 1000)
          : null,
      },
      update: {
        accessToken: data.access_token,
        refreshToken: data.refresh_token ?? null,
        tokenExpiresAt: data.expires_in
          ? new Date(Date.now() + data.expires_in * 1000)
          : null,
      },
    });
    this.logger.log('Fyers access token stored.');
  }
}
