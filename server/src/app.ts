import express from "express";
import type { NextFunction, Request, Response } from "express";
import { contractsRouter } from "./routes/contracts";

export const app = express();

app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    "Referrer-Policy": "no-referrer",
  });
  next();
});

app.use(express.json());

app.use("/api/contracts", contractsRouter);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Malformed JSON bodies are client errors (400); anything else is a server error.
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const status = (err as { status?: number } | null)?.status;
  if (status === 400) {
    res.status(400).json({ error: "Invalid JSON body" });
    return;
  }
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});
