import { createHmac, timingSafeEqual } from "node:crypto";
import { Request, RequestHandler, Response } from "express";
import { SubscriptionVerifyResponse, UserAuthResponse } from "@shared/api";

const SUBSCRIPTION_URL = "https://paystack.com/buy/today-predictions-vbmpjc";
const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface SubscriptionTokenPayload {
  reference: string;
  email?: string;
  issuedAt: number;
  expiresAt: number;
}

interface PaystackVerifyResponse {
  status: boolean;
  message?: string;
  data?: {
    status?: string;
    reference?: string;
    paid_at?: string;
    customer?: {
      email?: string;
    };
  };
}

function getSubscriptionToken(req: Request): string | undefined {
  const authorization = req.headers.authorization;
  if (!authorization) {
    return undefined;
  }

  const [scheme, token] = authorization.split(" ");
  if (scheme !== "Bearer" || !token) {
    return undefined;
  }

  return token.trim() || undefined;
}

function getSubscriptionTokenSecret(): string | undefined {
  const secret =
    process.env.SUBSCRIPTION_TOKEN_SECRET || process.env.PAYSTACK_SECRET_KEY;
  if (secret) {
    return secret;
  }

  if (process.env.NODE_ENV !== "production") {
    return "development-subscription-token-secret";
  }

  return undefined;
}

function encodeBase64Url(value: string): string {
  return Buffer.from(value).toString("base64url");
}

function decodeBase64Url(value: string): string {
  return Buffer.from(value, "base64url").toString("utf8");
}

function signPayload(encodedPayload: string, secret: string): string {
  return createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");
}

function signaturesMatch(
  expectedSignature: string,
  receivedSignature: string,
): boolean {
  const expected = Buffer.from(expectedSignature);
  const received = Buffer.from(receivedSignature);

  return (
    expected.length === received.length && timingSafeEqual(expected, received)
  );
}

export function createSubscriptionToken(
  reference: string,
  email?: string,
): string | undefined {
  const secret = getSubscriptionTokenSecret();
  if (!secret) {
    return undefined;
  }

  const issuedAt = Date.now();
  const payload: SubscriptionTokenPayload = {
    reference,
    email,
    issuedAt,
    expiresAt: issuedAt + TOKEN_TTL_MS,
  };
  const encodedPayload = encodeBase64Url(JSON.stringify(payload));
  const signature = signPayload(encodedPayload, secret);

  return `${encodedPayload}.${signature}`;
}

export function verifySubscriptionToken(
  token: string | undefined,
): SubscriptionTokenPayload | undefined {
  const secret = getSubscriptionTokenSecret();
  if (!token || !secret) {
    return undefined;
  }

  const [encodedPayload, receivedSignature] = token.split(".");
  if (!encodedPayload || !receivedSignature) {
    return undefined;
  }

  const expectedSignature = signPayload(encodedPayload, secret);
  if (!signaturesMatch(expectedSignature, receivedSignature)) {
    return undefined;
  }

  try {
    const payload = JSON.parse(
      decodeBase64Url(encodedPayload),
    ) as SubscriptionTokenPayload;
    if (
      !payload.reference ||
      !payload.expiresAt ||
      payload.expiresAt <= Date.now()
    ) {
      return undefined;
    }

    return payload;
  } catch {
    return undefined;
  }
}

export function hasActiveSubscription(req: Request): boolean {
  return !!verifySubscriptionToken(getSubscriptionToken(req));
}

export function requireActiveSubscription(
  req: Request,
  res: Response,
): boolean {
  if (hasActiveSubscription(req)) {
    return true;
  }

  res.status(401).json({
    error: "Subscription required",
    subscriptionUrl: SUBSCRIPTION_URL,
  });
  return false;
}

async function verifyPaystackTransaction(
  reference: string,
): Promise<PaystackVerifyResponse> {
  const paystackSecretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!paystackSecretKey) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured");
  }

  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: {
        Authorization: `Bearer ${paystackSecretKey}`,
      },
    },
  );

  const data = (await response.json()) as PaystackVerifyResponse;
  if (!response.ok) {
    throw new Error(data.message || "Paystack verification failed");
  }

  return data;
}

export const handleVerifySubscription: RequestHandler = async (req, res) => {
  const reference =
    typeof req.body?.reference === "string" ? req.body.reference.trim() : "";
  if (!reference) {
    res.status(400).json({ error: "Payment reference is required" });
    return;
  }

  try {
    const verification = await verifyPaystackTransaction(reference);
    if (!verification.status || verification.data?.status !== "success") {
      res.status(402).json({
        error: "Payment has not been completed",
        subscriptionUrl: SUBSCRIPTION_URL,
      });
      return;
    }

    const verifiedReference = verification.data.reference || reference;
    const token = createSubscriptionToken(
      verifiedReference,
      verification.data.customer?.email,
    );

    if (!token) {
      res
        .status(500)
        .json({ error: "Subscription token signing is not configured" });
      return;
    }

    const response: SubscriptionVerifyResponse = {
      token,
      isSubscribed: true,
      email: verification.data.customer?.email,
    };

    res.json(response);
  } catch (error) {
    console.error("Error verifying Paystack subscription:", error);
    res.status(502).json({ error: "Unable to verify subscription payment" });
  }
};

export const handleCheckAuth: RequestHandler = (req, res) => {
  const subscription = verifySubscriptionToken(getSubscriptionToken(req));
  const isSubscribed = !!subscription;

  const response: UserAuthResponse = {
    isSubscribed,
    userId: subscription?.reference,
    email: subscription?.email,
  };

  res.json(response);
};
