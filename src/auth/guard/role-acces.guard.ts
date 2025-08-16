import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import {
  Policy,
  REQUIRE_POLICIES_KEY,
} from 'src/common/decorator/require-permissions/require-permissions.decorator';

@Injectable()
export class RoleAccessGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const requiredPolicies = this.reflector.getAllAndOverride<Policy[]>(
      REQUIRE_POLICIES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Si no hay políticas requeridas, permitir acceso
    if (!requiredPolicies || requiredPolicies.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || !user.roles) {
      throw new UnauthorizedException('Usuario no autenticado correctamente');
    }

    // Extraer todos los permisos de todos los roles del usuario
    const userPermissions = user.roles.flatMap(
      (role) => role.permissions || [],
    );

    console.log('User permissions:', userPermissions);

    // Verificar si el usuario tiene alguno de los permisos requeridos
    const hasRequiredPermission = requiredPolicies.some((policy) =>
      userPermissions.some(
        (permission) =>
          permission.resource === policy.resource &&
          permission.action === policy.action,
      ),
    );

    if (!hasRequiredPermission) {
      const requiredPermsString = requiredPolicies
        .map((p) => `${p.resource}:${p.action}`)
        .join(', ');

      throw new UnauthorizedException('Access dinied');
    }

    return true;
  }
}
