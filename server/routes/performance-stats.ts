import { RequestHandler } from "express";

export const handlePerformanceStats: RequestHandler = async (req, res) => {
  const market = req.query.market || "classic";
  const url = `https://football-prediction-api.p.rapidapi.com/api/v2/performance-stats?market=${market}`;

  const options = {
    method: "GET",
    headers: {
      "x-rapidapi-key": process.env.RAPIDAPI_KEY || "",
      "x-rapidapi-host": "football-prediction-api.p.rapidapi.com",
      "Content-Type": "application/json",
    },
  };

  try {
    const response = await fetch(url, options);

    if (!response.ok) {
      console.error(`API Error: ${response.status} ${response.statusText}`);
      return res.status(response.status).json({
        error: `Failed to fetch performance stats: ${response.statusText}`
      });
    }

    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error("Error fetching performance stats:", error);
    res.status(500).json({
      error: "Failed to fetch performance stats",
      details: error instanceof Error ? error.message : "Unknown error"
    });
  }
};
