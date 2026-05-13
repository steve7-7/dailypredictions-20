import { describe, expect, it, beforeEach } from "vitest";
import { Request } from "express";
import {
  createSubscriptionToken,
  hasActiveSubscription,
  verifySubscriptionToken,
} from "./auth";

function requestWithAuthorization(authorization?: string): Request {
  return {
    headers: authorization ? { authorization } : {},
  } as Request;
}

describe("subscription authentication", () => {
  beforeEach(() => {
    process.env.SUBSCRIPTION_TOKEN_SECRET = "test-subscription-secret";
  });

  it("rejects arbitrary bearer values", () => {
    expect(
      hasActiveSubscription(requestWithAuthorization("Bearer anything-at-all")),
    ).toBe(false);
  });

  it("rejects non-bearer authorization headers", () => {
    const token = createSubscriptionToken("reference-123");

    expect(
      hasActiveSubscription(requestWithAuthorization(`Basic ${token}`)),
    ).toBe(false);
  });

  it("accepts signed subscription tokens", () => {
    const token = createSubscriptionToken(
      "reference-123",
      "subscriber@example.com",
    );

    expect(token).toBeDefined();
    expect(
      hasActiveSubscription(requestWithAuthorization(`Bearer ${token}`)),
    ).toBe(true);
    expect(verifySubscriptionToken(token)?.email).toBe(
      "subscriber@example.com",
    );
  });
});
