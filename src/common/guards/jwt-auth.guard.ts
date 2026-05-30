import { ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { SessionService } from 'src/services/redis/session.service';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
    constructor(
        private reflector: Reflector,
        private sessionService: SessionService,
    ) {
        super();
    }

    async canActivate(ctx: ExecutionContext): Promise<boolean> {
        const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
            ctx.getHandler(),
            ctx.getClass(),
        ]);
        if (isPublic) return true;

        const canActivate = await super.canActivate(ctx);
        if (!canActivate) return false;

        const request = ctx.switchToHttp().getRequest();
        const user = request.user;

        // session_id in JWT payload is the DB session.id (single source of truth)
        if (!user?.session_id || !user?.sub) {
            throw new UnauthorizedException('Invalid token: missing session information');
        }

        const authHeader = request.headers?.authorization as string;
        const rawToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

        if (!rawToken) {
            throw new UnauthorizedException('Invalid token');
        }

        const isSessionValid = await this.sessionService.validateSession(
            user.session_id,
            user.sub,
        );

        if (!isSessionValid) {
            throw new UnauthorizedException('Session has been invalidated or expired');
        }

        const isTokenValid = await this.sessionService.validateAccessToken(
            user.session_id,
            rawToken,
        );

        if (!isTokenValid) {
            throw new UnauthorizedException('Token has been revoked or is invalid');
        }

        return true;
    }
}