import { defineMiddleware, sequence } from "astro:middleware";

// Middleware that does nothing
const noopMiddleware = defineMiddleware(async (context, next) => {
  return await next();
});

export const onRequest = sequence(noopMiddleware);
