import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";
import { getClientIp } from "../common/client-ip";
import { RateLimitService, readPositiveInt } from "../common/rate-limit.service";
import { timingSafeEqualString } from "../common/timing-safe";
import { getConfiguredAdminSecret } from "./admin-secret";

function extractProvidedSecret(req: Request): string | undefined {
  const headerSecret = req.headers["x-admin-secret"];
  if (typeof headerSecret === "string" && headerSecret.trim()) {
    return headerSecret.trim();
  }

  const authorization = req.headers.authorization;
  if (typeof authorization === "string") {
    const match = authorization.match(/^Bearer\s+(.+)$/i);
    if (match?.[1]?.trim()) return match[1].trim();
  }

  return undefined;
}

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(private readonly rateLimit: RateLimitService) {}

  canActivate(context: ExecutionContext): boolean {
    const configured = getConfiguredAdminSecret();
    if (!configured) {
      throw new ServiceUnavailableException(
        "Admin access is not configured on this server."
      );
    }

    const req = context.switchToHttp().getRequest<Request>();
    const provided = extractProvidedSecret(req);
    if (!provided || !timingSafeEqualString(provided, configured)) {
      this.rateLimit.consume({
        key: `admin-auth:${getClientIp(req)}`,
        limit: readPositiveInt("RATE_LIMIT_ADMIN_MAX", 10),
        windowMs: readPositiveInt("RATE_LIMIT_ADMIN_WINDOW_MS", 15 * 60 * 1000),
      });
      throw new UnauthorizedException("Invalid admin credentials.");
    }

    return true;
  }
}
