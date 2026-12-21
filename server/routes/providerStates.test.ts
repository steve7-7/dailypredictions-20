import type { NextFunction, Request, RequestHandler, Response } from "express";
import { afterEach, describe, expect, it, vi } from "vitest";
import { handleBetminerAccumulators } from "./betminer-accumulators";
import { handleLiveMatches } from "./live-matches";
import { handlePredictions } from "./predictions";

function mockResponse() {
  const res = {
    status: vi.fn(),
    json: vi.fn(),
  };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  return res;
}

async function invoke(
  handler: RequestHandler,
  res: ReturnType<typeof mockResponse>,
): Promise<void> {
  await handler(
    { method: "GET", query: {} } as Request,
    res as unknown as Response,
    vi.fn() as NextFunction,
  );
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("unconfigured provider states", () => {
  it.each([
    ["PREDICTIONS_KEY", handlePredictions, "Predictions"],
    ["ALLSPORTS_API_KEY", handleLiveMatches, "Live scores"],
    ["RAPIDAPI_KEY", handleBetminerAccumulators, "Accumulators"],
  ] as const)(
    "returns 503 instead of demonstration rows when %s is missing",
    async (environmentKey, handler, label) => {
      vi.stubEnv(environmentKey, "");
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);
      const res = mockResponse();

      await invoke(handler, res);

      expect(res.status).toHaveBeenCalledWith(503);
      expect(res.json).toHaveBeenCalledWith({
        error: `${label} are temporarily unavailable because the provider is not configured`,
      });
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );
});
