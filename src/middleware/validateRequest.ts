import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

type TRequestSchemas = {
    body?: ZodType
    params?: ZodType
    query?: ZodType
}

// Validates path params, query and body. The parsed (trimmed / transformed)
// body replaces req.body; params and query are read-only getters in Express 5,
// so they are only validated.
const validateRequest = (schemas: TRequestSchemas) => {
    return async (req: Request, _res: Response, next: NextFunction) => {
        if (schemas.params) {
            await schemas.params.parseAsync(req.params);
        }
        if (schemas.query) {
            await schemas.query.parseAsync(req.query);
        }
        if (schemas.body) {
            req.body = await schemas.body.parseAsync(req.body ?? {});
        }
        next();
    }
}

export default validateRequest;
