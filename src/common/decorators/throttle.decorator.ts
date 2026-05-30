import { SetMetadata } from '@nestjs/common';
import { THROTTLE_KEY } from '../constants/throttle.constant';

export interface ThrottleOptions {
  limit: number;
  ttl: number;
}

export const Throttle = (limit: number, ttl: number) =>
  SetMetadata(THROTTLE_KEY, { limit, ttl });
