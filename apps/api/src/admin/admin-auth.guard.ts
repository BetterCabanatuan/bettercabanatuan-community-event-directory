import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";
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
      throw new UnauthorizedException("Invalid admin credentials.");
    }

    return true;
  }
}
