// Node.js + Express microservice (project brief). Serves the specimen catalog as JSON: GET /health, /specimens, /specimens/:id.
import express from "express";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export function createCatalog(path = process.env.CATALOG_PATH || new URL("../frontend/public/specimens/catalog.json", import.meta.url)) {
  const specimens = JSON.parse(readFileSync(path, "utf8")).map(({ id, volcano, eruption, image, magnification, width, height }) => ({
    id, volcano, eruption, image, magnification, width, height,
  }));
  const byId = new Map(specimens.map(specimen => [specimen.id, specimen]));
  const app = express();
  app.disable("x-powered-by");
  app.get("/health", (_req, res) => res.json({ status: "ok", count: specimens.length }));
  app.get("/specimens", (req, res) => {
    const { volcano } = req.query;
    if (volcano !== undefined && typeof volcano !== "string") {
      return res.status(400).json({ detail: "Supply a single volcano name." });
    }
    const result = volcano ? specimens.filter(item => item.volcano.toLowerCase() === volcano.trim().toLowerCase()) : specimens;
    return res.json(result);
  });
  app.get("/specimens/:id", (req, res) => {
    const specimen = byId.get(req.params.id);
    if (!specimen) return res.status(404).json({ detail: "Specimen unavailable." });
    return res.json(specimen);
  });
  return app;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const port = Number(process.env.PORT || 4000);
  createCatalog().listen(port, "0.0.0.0", () => console.log(`EJECTA specimen catalog listening on ${port}`));
}
