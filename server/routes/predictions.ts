import { RequestHandler } from "express";

export const handlePredictions: RequestHandler = async (req, res) => {
  const apiKey = process.env.PREDICTIONS_KEY;

  if (!apiKey) {
    console.error("PREDICTIONS_KEY environment variable is not set");
    return res.status(500).json({
      error: "API key not configured",
      details: "PREDICTIONS_KEY environment variable is missing"
    });
  }

  const url =
    "https://football-prediction-api.p.rapidapi.com/api/v2/predictions?market=classic";
  const options = {
    method: "GET",
    headers: {
      "x-rapidapi-key": apiKey,
      "x-rapidapi-host": "football-prediction-api.p.rapidapi.com",
      "Content-Type": "application/json",
    },
  };

  try {
    const response = await fetch(url, options);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Predictions API error: ${response.status} ${response.statusText}`, errorText);
      return res.status(response.status).json({
        error: `Failed to fetch predictions: ${response.statusText}`,
        status: response.status
      });
    }

    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error("Error fetching predictions:", error);
    res.status(500).json({
      error: "Failed to fetch predictions",
      details: error instanceof Error ? error.message : "Unknown error"
    });
  }
};
