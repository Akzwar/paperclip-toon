import { encodeSafe } from "@paperclipai/adapter-utils";
import type { Request, Response, NextFunction } from "express";

/**
 * Middleware: encode API responses as TOON when ?format=toon is present.
 *
 * Intercepts res.json() and replaces it with TOON serialization.
 * Content-Type is set to text/plain; charset=utf-8; format=toon.
 * Without ?format=toon the middleware is a no-op — all existing JSON responses
 * continue to work unchanged.
 */
export function toonFormatMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (req.query.format !== "toon") {
    next();
    return;
  }

  res.json = (body: unknown): Response => {
    res.setHeader("Content-Type", "text/plain; charset=utf-8; format=toon");
    return res.send(encodeSafe(body, "toon"));
  };

  next();
}
