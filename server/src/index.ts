import { app } from "./app";
import { env } from "./env";
import { logger } from "./logger";

app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, "API listening");
});
