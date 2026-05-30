import { CanActivate, ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import { AppException } from '../exceptions/app.exception';
import ERROR_CODES from '../constants/error-codes.json';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../services/prisma/prisma.service';
import { RedisService } from '../../services/redis/redis.service';
import { PERMISSION_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) { }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermission =
      this.reflector.get<string>(PERMISSION_KEY, context.getHandler()) ??
      this.reflector.get<string>(PERMISSION_KEY, context.getClass());

    if (!requiredPermission) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user?.sub) {
      throw new AppException(ERROR_CODES.AUTH.UNAUTHORIZED, 'Pengguna tidak terautentikasi', HttpStatus.FORBIDDEN);
    }

    const cacheKey = `user:${user.sub}:status`;

    let userStatus = await this.redis.get(cacheKey);

    if (!userStatus) {
      const dbUser = await this.prisma.user.findUnique({
        where: { id: user.sub },
        select: {
          status: true,
          deleted_at: true,
          role: {
            select: {
              permissions: true,
            },
          },
        },
      });

      if (!dbUser) {
        throw new AppException(ERROR_CODES.USER.NOT_FOUND, undefined, HttpStatus.FORBIDDEN);
      }

      userStatus = {
        status: dbUser.status,
        deleted: !!dbUser.deleted_at,
        permissions: dbUser.role?.permissions || [],
      };

      await this.redis.set(cacheKey, userStatus, 600);
    }

    if (userStatus.deleted) {
      throw new AppException(ERROR_CODES.GENERAL.FORBIDDEN, 'Akun pengguna telah dihapus', HttpStatus.FORBIDDEN);
    }

    if (userStatus.status === 'suspended') {
      throw new AppException(ERROR_CODES.AUTH.ACCOUNT_SUSPENDED, undefined, HttpStatus.FORBIDDEN);
    }

    const permissionSet = new Set(userStatus.permissions);

    if (permissionSet.has('system:manage')) return true;

    if (!permissionSet.has(requiredPermission)) {
      throw new AppException(ERROR_CODES.GENERAL.FORBIDDEN, `Anda tidak memiliki izin akses`, HttpStatus.FORBIDDEN);
    }

    return true;
  }
}
