import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }).refine(value =>
    /^postgres(ql)?:\/\//.test(value) && Boolean(URL.parse(value)?.hostname)),
  CORS_ORIGIN: z.url({ protocol: /^https?$/ }).refine(
    value => value === URL.parse(value)?.origin, "Use the exact origin without a trailing slash"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error", "fatal"]).default("info"),
});

export function parseEnv(source: NodeJS.ProcessEnv) {
  return schema.safeParse(source);
}

const parsed = parseEnv(process.env);
if (!parsed.success) {
  const names = new Set(parsed.error.issues.map(issue => issue.path[0]));
  console.error(`Invalid or missing environment variables: ${[...names].join(", ")}. See .env.example.`);
  process.exit(1);
}
export const env = parsed.data;
