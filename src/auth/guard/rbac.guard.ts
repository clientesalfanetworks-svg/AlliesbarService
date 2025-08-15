import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import {
  POLICIES_KEY,
  Policy,
} from 'src/common/decorator/days-validation/require-permissions.decorator';

@Injectable()
export class RoleAccessGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const requiredPolicies = this.reflector.getAllAndOverride<Policy[]>(
      POLICIES_KEY,
      [context.getHandler(), context.getClass()],
    );

    console.log('Policies+++', requiredPolicies);

    return true;
  }
}
