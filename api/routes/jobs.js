import express from "express";
import fetch from "node-fetch";

const router = express.Router();

const JSEARCH_API_HOST = "jsearch.p.rapidapi.com";
const JSEARCH_API_URL = `https://${JSEARCH_API_HOST}/search`;

// GET /jobs?query=developer&page=1&num_pages=1
router.get("/", async (req, res) => {
  const apiKey = process.env.RAPIDAPI_KEY;

  if (!apiKey) {
    console.error("RAPIDAPI_KEY is not set in environment variables.");
    return res.status(500).json({ error: "Server configuration error." });
  }

  try {
    const { query = "developer", page = 1, num_pages = 1 } = req.query;

    const params = new URLSearchParams({
      query,
      page,
      num_pages,
    });

    const url = `${JSEARCH_API_URL}?${params.toString()}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "x-rapidapi-key": apiKey,
        "x-rapidapi-host": JSEARCH_API_HOST,
      },
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error(
        `JSearch API error: ${response.status} ${response.statusText}`,
        errorBody
      );
      throw new Error(`JSearch API responded with status ${response.status}`);
    }

    const data = await response.json();
    res.json(data);
  } catch (err) {
    console.error("Error fetching jobs from JSearch API:", err);
    res.status(500).json({ error: "Failed to fetch jobs" });
  }
});

export default router;
