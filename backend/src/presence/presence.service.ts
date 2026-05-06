import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class PresenceService {
  private redis: Redis;

  constructor(config: ConfigService) {
    this.redis = new Redis({
      host: config.get<string>('REDIS_HOST', 'localhost'),
      port: config.get<number>('REDIS_PORT', 6379),
    });
  }

  async setOnline(userId: string) {
    await this.redis.setex(`presence:${userId}`, 300, '1');
  }

  async setOffline(userId: string) {
    await this.redis.del(`presence:${userId}`);
  }

  async isOnline(userId: string): Promise<boolean> {
    const val = await this.redis.get(`presence:${userId}`);
    return !!val;
  }

  async getOnlineUsers(userIds: string[]): Promise<string[]> {
    if (!userIds.length) return [];
    const keys = userIds.map((id) => `presence:${id}`);
    const values = await this.redis.mget(...keys);
    return userIds.filter((_, i) => !!values[i]);
  }

  getRedisClient(): Redis {
    return this.redis;
  }
}
