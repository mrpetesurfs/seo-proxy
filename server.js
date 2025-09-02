import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import * as cheerio from "cheerio";

const app = express();
app.use(cors({ origin: "*" })); // allow all for testing

// Health check
app.get("/", (_, res) => res.json({ ok: true, service: "seo-proxy" }));

// Crawl endpoint
app.get("/api/crawl", async (req, res) => {
  try {
    const { url } = req.query;
    if (!url) return res.status(400).json({ error: "Missing url" });

    const html = await (await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } })).text();
    const $ = cheerio.load(html);

    // Simple signals
    const title = $("title").text() || "No title";
    const desc = $('meta[name="description"]').attr("content") || "No description";
    const h1 = $("h1").first().text() || "No H1";
    const wc = $("body").text().split(/\s+/).length;

    const contentScore = Math.min(100, Math.round(Math.log10(Math.max(10, wc)) * 20));
    const techScore = $('link[rel="canonical"]').length ? 80 : 60;
    const authorityScore = 55;
    const localScore = /contact/i.test(html) ? 65 : 45;
    const overall = Math.round(contentScore * 0.6 + techScore * 0.2 + authorityScore * 0.1 + localScore * 0.1);

    res.json({
      domain: url,
      google: {
        overall,
        verdict: "Auto verdict from crawl",
        strengths: [`Title: ${title}`, `Meta: ${desc}`, `H1: ${h1}`],
        fixes: ["Expand content", "Improve schema", "Get backlinks"],
        gain: { text: "Could gain ~20% more visibility" },
        kpis: { visibility: overall, trafficPotential: 70, contentReadiness: contentScore, authority: authorityScore },
        details: {
          overview: { score: overall },
          content: { "Topical coverage": contentScore },
          technical: { "Canonical/HTTPS": techScore },
          authority: { "Referring domains": authorityScore },
          local: { "NAP consistency": localScore }
        }
      },
      chatgpt: {
        overall: overall - 5,
        verdict: "Readable but improve authority signals.",
        strengths: ["Plain English", "Readable structure"],
        fixes: ["Add bios", "FAQ schema", "Cite sources"],
        gain: { text: "Could lift AI visibility by ~15%" },
        kpis: { visibility: overall - 5, trafficPotential: 72, contentReadiness: contentScore - 3, authority: 52 },
        details: {
          overview: { score: overall - 5 },
          content: { "Entity clarity": 65 },
          technical: { "Schema coverage": 40 },
          authority: { "Credible mentions": 50 },
          local: { "Entity graph consistency": 60 }
        }
      }
    });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, () => console.log(`SEO proxy listening on port ${PORT}`));

