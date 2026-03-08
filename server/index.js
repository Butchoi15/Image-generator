import "dotenv/config";
import express from "express";
import cors from "cors";

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const GEMINI_API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent";

app.post("/api/generate", async (req, res) => {
  const { prompt } = req.body;

  if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
    return res.status(400).json({ error: "A prompt is required." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return res.status(500).json({ error: "Gemini API key is not configured. Add it to the .env file." });
  }

  try {
    const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt.trim() }] }],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
        },
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API error:", JSON.stringify(data, null, 2));
      const msg = data?.error?.message || "API request failed";
      if (response.status === 400) {
        return res.status(400).json({ error: `Bad request: ${msg}` });
      }
      if (response.status === 403 || response.status === 401) {
        return res.status(401).json({ error: "Invalid API key. Check your .env file." });
      }
      if (response.status === 429) {
        return res.status(429).json({ error: "Rate limit exceeded. Please wait a moment and try again." });
      }
      return res.status(response.status).json({ error: msg });
    }

    const parts = data?.candidates?.[0]?.content?.parts;
    if (!parts) {
      return res.status(500).json({ error: "No content returned from the API." });
    }

    let imageData = null;
    let textResponse = null;

    for (const part of parts) {
      if (part.inlineData) {
        imageData = part.inlineData;
      }
      if (part.text) {
        textResponse = part.text;
      }
    }

    if (!imageData) {
      return res.status(500).json({
        error: textResponse || "No image was generated. Try a different prompt.",
      });
    }

    const imageUrl = `data:${imageData.mimeType};base64,${imageData.data}`;
    res.json({ imageUrl, revisedPrompt: textResponse });
  } catch (err) {
    console.error("Image generation error:", err.message);
    res.status(500).json({ error: "Failed to generate image. Please try again." });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
