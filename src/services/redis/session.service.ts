import { Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';
import { RedisService } from './redis.service';

interface SessionData {
  userId: string;
  role: string;
  deviceId?: string;
  deviceName?: string;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

@Injectable()
export class SessionService {
  private readonly logger = new Logger(SessionService.name);
  private readonly SESSION_PREFIX = 'session';
  private readonly USER_SESSIONS_PREFIX = 'user_sessions';
  private readonly ACCESS_TOKEN_PREFIX = 'access_token';

  constructor(private readonly redis: RedisService) {}

  private getSessionKey(sessionId: string): string {
    return `${this.SESSION_PREFIX}:${sessionId}`;
  }

  private getUserSessionsKey(userId: string): string {
    return `${this.USER_SESSIONS_PREFIX}:${userId}`;
  }

  private getAccessTokenKey(sessionId: string): string {
    return `${this.ACCESS_TOKEN_PREFIX}:${sessionId}`;
  }

  private hashToken(rawToken: string): string {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
  }

  async createSession(
    sessionId: string,
    userId: string,
    role: string,
    ttlSeconds: number,
    metadata?: {
      deviceId?: string;
      deviceName?: string;
      ipAddress?: string;
      userAgent?: string;
    },
  ): Promise<void> {
    try {
      const sessionData: SessionData = {
        userId,
        role,
        deviceId: metadata?.deviceId,
        deviceName: metadata?.deviceName,
        ipAddress: metadata?.ipAddress,
        userAgent: metadata?.userAgent,
        createdAt: new Date().toISOString(),
      };

      const sessionKey = this.getSessionKey(sessionId);
      const userSessionsKey = this.getUserSessionsKey(userId);

      await this.redis.set(sessionKey, sessionData, ttlSeconds);

      const client = this.redis.getClient();
      await client.sadd(userSessionsKey, sessionId);
      await client.expire(userSessionsKey, ttlSeconds);

      this.logger.log(`Session created: ${sessionId} for user ${userId}`);
    } catch (error) {
      this.logger.error(`Failed to create session ${sessionId}:`, error);
      throw error;
    }
  }

  async getSession(sessionId: string): Promise<SessionData | null> {
    try {
      const sessionKey = this.getSessionKey(sessionId);
      const sessionData = await this.redis.get(sessionKey);
      return sessionData;
    } catch (error) {
      this.logger.error(`Failed to get session ${sessionId}:`, error);
      return null;
    }
  }

  async validateSession(sessionId: string, userId: string): Promise<boolean> {
    try {
      const session = await this.getSession(sessionId);
      if (!session) {
        this.logger.warn(`Session not found: ${sessionId}`);
        return false;
      }

      if (session.userId !== userId) {
        this.logger.warn(`Session user mismatch: ${sessionId}`);
        return false;
      }

      return true;
    } catch (error) {
      this.logger.error(`Failed to validate session ${sessionId}:`, error);
      return false;
    }
  }

  async invalidateSession(sessionId: string): Promise<void> {
    try {
      const session = await this.getSession(sessionId);
      if (!session) {
        return;
      }

      const sessionKey = this.getSessionKey(sessionId);
      const userSessionsKey = this.getUserSessionsKey(session.userId);

      await this.redis.del(sessionKey);
      await this.revokeAccessToken(sessionId);

      const client = this.redis.getClient();
      await client.srem(userSessionsKey, sessionId);

      this.logger.log(`Session invalidated: ${sessionId}`);
    } catch (error) {
      this.logger.error(`Failed to invalidate session ${sessionId}:`, error);
    }
  }

  async invalidateAllUserSessions(userId: string): Promise<void> {
    try {
      const userSessionsKey = this.getUserSessionsKey(userId);
      const client = this.redis.getClient();

      const sessionIds = await client.smembers(userSessionsKey);

      if (sessionIds.length > 0) {
        const pipeline = client.pipeline();
        sessionIds.forEach((sessionId) => {
          pipeline.del(this.getSessionKey(sessionId));
          pipeline.del(this.getAccessTokenKey(sessionId));
        });
        pipeline.del(userSessionsKey);
        await pipeline.exec();

        this.logger.log(`All sessions invalidated for user: ${userId} (${sessionIds.length} sessions)`);
      }
    } catch (error) {
      this.logger.error(`Failed to invalidate all sessions for user ${userId}:`, error);
    }
  }

  async getUserActiveSessions(userId: string): Promise<string[]> {
    try {
      const userSessionsKey = this.getUserSessionsKey(userId);
      const client = this.redis.getClient();
      const sessionIds = await client.smembers(userSessionsKey);
      return sessionIds;
    } catch (error) {
      this.logger.error(`Failed to get active sessions for user ${userId}:`, error);
      return [];
    }
  }

  async storeAccessToken(sessionId: string, rawToken: string, ttlSeconds: number): Promise<void> {
    try {
      const tokenHash = this.hashToken(rawToken);
      const key = this.getAccessTokenKey(sessionId);
      await this.redis.set(key, tokenHash, ttlSeconds);
      this.logger.log(`Access token stored for session: ${sessionId}`);
    } catch (error) {
      this.logger.error(`Failed to store access token for session ${sessionId}:`, error);
      throw error;
    }
  }

  async validateAccessToken(sessionId: string, rawToken: string): Promise<boolean> {
    try {
      const key = this.getAccessTokenKey(sessionId);
      const storedHash = await this.redis.get(key);
      if (!storedHash) {
        this.logger.warn(`Access token not found in Redis for session: ${sessionId}`);
        return false;
      }
      const tokenHash = this.hashToken(rawToken);
      return storedHash === tokenHash;
    } catch (error) {
      this.logger.error(`Failed to validate access token for session ${sessionId}:`, error);
      return false;
    }
  }

  async revokeAccessToken(sessionId: string): Promise<void> {
    try {
      const key = this.getAccessTokenKey(sessionId);
      await this.redis.del(key);
      this.logger.log(`Access token revoked for session: ${sessionId}`);
    } catch (error) {
      this.logger.error(`Failed to revoke access token for session ${sessionId}:`, error);
    }
  }

  async refreshSessionTTL(sessionId: string, ttlSeconds: number): Promise<void> {
    try {
      const session = await this.getSession(sessionId);
      if (!session) {
        return;
      }

      const sessionKey = this.getSessionKey(sessionId);
      const userSessionsKey = this.getUserSessionsKey(session.userId);

      const client = this.redis.getClient();
      await client.expire(sessionKey, ttlSeconds);
      await client.expire(userSessionsKey, ttlSeconds);
    } catch (error) {
      this.logger.error(`Failed to refresh session TTL ${sessionId}:`, error);
    }
  }
}
