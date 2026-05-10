import { Inject, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import {
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import Redis from 'ioredis';
import { REDIS_SUBSCRIBER } from '../../redis/redis.module';
import { OrdersService } from '../orders/orders.service';

/**
 * Live market-data gateway.
 *
 * Browser connects via Socket.IO. It emits `subscribe` with a list of
 * fyers symbols it wants ticks for. The gateway joins a room per symbol
 * and forwards pub/sub messages from Redis ("tick:<symbol>") as
 * Socket.IO events "tick" to those rooms.
 *
 * Also listens to "fill" events from the tick-worker, which trigger
 * OrdersService.fill(orderId, price) — persisting the fill in DB.
 */
@WebSocketGateway({ cors: { origin: '*' } })
export class MarketDataGateway
  implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit, OnModuleDestroy
{
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(MarketDataGateway.name);

  constructor(
    @Inject(REDIS_SUBSCRIBER) private readonly sub: Redis,
    private readonly orders: OrdersService,
  ) {}

  async onModuleInit() {
    await this.sub.psubscribe('tick:*');
    await this.sub.subscribe('fill', 'order.cancelled');
    this.sub.on('pmessage', (_pattern, channel, message) => {
      const symbol = channel.replace(/^tick:/, '');
      this.server.to(`sym:${symbol}`).emit('tick', JSON.parse(message));
    });
    this.sub.on('message', (channel, message) => {
      if (channel === 'fill') {
        this.handleFill(message).catch((err) => this.logger.error(err));
      }
    });
    this.logger.log('MarketData gateway ready');
  }

  async onModuleDestroy() {
    await this.sub.quit();
  }

  handleConnection(client: Socket) {
    this.logger.debug(`Socket connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.debug(`Socket disconnected: ${client.id}`);
  }

  @SubscribeMessage('subscribe')
  async onSubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() symbols: string[],
  ) {
    if (!Array.isArray(symbols)) return;
    for (const s of symbols) await client.join(`sym:${s}`);
  }

  @SubscribeMessage('unsubscribe')
  async onUnsubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() symbols: string[],
  ) {
    if (!Array.isArray(symbols)) return;
    for (const s of symbols) await client.leave(`sym:${s}`);
  }

  private async handleFill(message: string) {
    try {
      const payload = JSON.parse(message) as { orderId: string; price: number };
      await this.orders.fill(payload.orderId, payload.price);
    } catch (err) {
      this.logger.error(`Bad fill payload: ${String(err)}`);
    }
  }
}
