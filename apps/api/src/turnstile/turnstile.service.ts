import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";

const SITEVERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

interface SiteverifyResponse {
  success?: boolean;
  "error-codes"?: string[];
}

@Injectable()
export class TurnstileService {
  isRequired(): boolean {
    if (process.env.TURNSTILE_SECRET_KEY?.trim()) return true;
    return process.env.NODE_ENV === "production";
  }

  async verify(token: string | undefined, remoteIp?: string): Promise<void> {
    const secret = process.env.TURNSTILE_SECRET_KEY?.trim();

    if (!secret) {
      if (process.env.NODE_ENV === "production") {
        throw new ServiceUnavailableException(
          "Turnstile is not configured on this server."
        );
      }
      return;
    }

    if (!token?.trim()) {
      throw new BadRequestException(
        "Please complete the anti-spam check and try again."
      );
    }

    const body = new URLSearchParams({
      secret,
      response: token.trim(),
    });
    if (remoteIp) body.set("remoteip", remoteIp);

    let payload: SiteverifyResponse;
    try {
      const response = await fetch(SITEVERIFY_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
        signal: AbortSignal.timeout(5000),
      });
      payload = (await response.json()) as SiteverifyResponse;
    } catch {
      throw new ServiceUnavailableException(
        "Could not verify the anti-spam check. Please try again."
      );
    }

    if (!payload.success) {
      throw new BadRequestException(
        "Anti-spam verification failed. Please refresh the check and try again."
      );
    }
  }
}
