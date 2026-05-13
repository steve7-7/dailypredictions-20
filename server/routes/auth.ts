import { Request, RequestHandler, Response } from "express";
import { UserAuthResponse } from "@shared/api";

function getSubscriptionToken(req: Request): string | undefined {
  return req.headers.authorization?.replace("Bearer ", "").trim() || undefined;
}

export function hasActiveSubscription(req: Request): boolean {
  // In production, replace this token check with Paystack subscription verification
  // and a database-backed subscriber record.
  return !!getSubscriptionToken(req);
}

export function requireActiveSubscription(req: Request, res: Response): boolean {
  if (hasActiveSubscription(req)) {
    return true;
  }

  res.status(401).json({
    error: "Subscription required",
    subscriptionUrl: "https://paystack.com/buy/today-predictions-vbmpjc",
  });
  return false;
}

export const handleCheckAuth: RequestHandler = (req, res) => {
  const isSubscribed = hasActiveSubscription(req);

  const response: UserAuthResponse = {
    isSubscribed,
    userId: isSubscribed ? "user-123" : undefined,
  };

  res.json(response);
};
