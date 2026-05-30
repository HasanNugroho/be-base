import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET') || 'super_secret_jwt_key',
    });
  }

  async validate(payload: any) {
    if (!payload || !payload.sub || !payload.session_id) {
      throw new UnauthorizedException('Token tidak valid atau tidak lengkap');
    }

    return {
      userId: payload.sub,
      sub: payload.sub,
      session_id: payload.session_id,
      role: payload.role,
    };
  }
}
