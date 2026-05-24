import { RequestHandler } from "express";

export const handleLiveMatches: RequestHandler = async (req, res) => {
  const apiKey = process.env.ALLSPORTS_API_KEY;

  if (!apiKey) {
    console.error("ALLSPORTS_API_KEY environment variable is not set");
    return res.status(500).json({
      error: "API key not configured",
      details: "ALLSPORTS_API_KEY environment variable is missing"
    });
  }

  const apiHost = "allsportsapi2.p.rapidapi.com";

  const url = "https://allsportsapi2.p.rapidapi.com/api/matches/live";

  const options = {
    method: "GET" as const,
    headers: {
      "x-rapidapi-key": apiKey,
      "x-rapidapi-host": apiHost,
      "Content-Type": "application/json",
    },
  };

  try {
    console.log("Fetching live matches from AllSports API...");
    const response = await fetch(url, options);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `AllSports API error: ${response.status} ${response.statusText}`,
        errorText,
      );
      return res.status(response.status).json({
        error: `Failed to fetch live matches: ${response.statusText}`,
        status: response.status,
      });
    }

    const data = await response.json();

    // Transform the API response to match our expected format
    const matches = Array.isArray(data.events) ? data.events : [];

    console.log(
      `Live matches fetched: ${matches.length} events`,
    );
    res.json(matches);
  } catch (error) {
    console.error("Error fetching live matches:", error);
    res.status(500).json({
      error: "Failed to fetch live matches",
      details: error instanceof Error ? error.message : "Unknown error",
    });
  }
};
