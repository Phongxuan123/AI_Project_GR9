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

app.use(express.json({ limit: "100kb" }));

app.use("/api/contracts", contractsRouter);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Not found" });
});

const requestErrorMessages: Partial<Record<number, string>> = {
  400: "Invalid JSON body",
  413: "Request body is too large",
  415: "Unsupported request format",
};

// Preserve parser client errors while keeping request and database details out of logs and responses.
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (res.headersSent) {
    res.destroy();
    return;
  }
  const status = typeof err === "object" && err !== null && "status" in err ? err.status : undefined;
  if (typeof status === "number") {
    const message = requestErrorMessages[status];
    if (message) {
      res.status(status).json({ error: message });
      return;
    }
  }
  console.error("Unhandled API error");
  res.status(500).json({ error: "Internal server error" });
});
