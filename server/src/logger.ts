import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";
import pino, { type DestinationStream } from "pino";
import pinoHttp from "pino-http";
import { env } from "./env";

export function requestId(header?: string) {
  return header && /^[A-Za-z0-9._-]{1,64}$/.test(header) ? header : randomUUID();
}

function safeError(error: unknown) {
  const err = error instanceof Error ? error : new Error("Unknown failure");
  const code = "code" in err ? err.code : "errorCode" in err ? err.errorCode : undefined;
  const clean = (text: string) => text.replaceAll(env.DATABASE_URL, "[Redacted]")
    .replace(/postgres(?:ql)?:\/\/[^\s]+/gi, "[Redacted]");
  return { type: err.name, code, message: clean(err.message), stack: clean(err.stack ?? err.message) };
}

export function makeLogger(destination?: DestinationStream) {
  return pino({
    level: env.LOG_LEVEL,
    serializers: { err: safeError },
    redact: [
      "req.headers.authorization", "req.headers.cookie", 'res.headers["set-cookie"]',
      ...["password", "token", "DATABASE_URL"].flatMap(key => [key, `*.${key}`, `*.*.${key}`]),
    ],
    transport: env.NODE_ENV === "development" && !destination ? { target: "pino-pretty" } : undefined,
  }, destination);
}

export const logger = makeLogger();

export function requestLogger(destination?: DestinationStream): RequestHandler {
  const http = pinoHttp({
    logger: destination ? makeLogger(destination) : logger,
    wrapSerializers: false,
    serializers: {
      req: (req: { method: string; url: string }) => ({ method: req.method, url: req.url.split("?")[0] }),
      err: safeError,
    },
    customProps: req => ({ reqId: req.id }),
    autoLogging: false,
    genReqId(req, res) {
      const id = requestId(req.headers["x-request-id"]?.toString());
      res.setHeader("x-request-id", id);
      return id;
    },
  });

  return (req, res, next) => {
    const start = performance.now();
    http(req, res, () => {
      // Emit the completion and any exception together, without headers or bodies.
      const complete = () => {
        const fields = {
          res: { statusCode: res.statusCode },
          responseTime: Math.round(performance.now() - start),
        };
        if (res.locals.failure) {
          req.log.error({ ...fields, err: res.locals.failure }, "request errored");
        } else {
          req.log.info(fields, "request completed");
        }
      };
      res.once("close", complete);
      next();
    });
  };
}
