import { ApiError } from '../utils/errors.js';

/**
 * Validate request segments (`body`, `query`, `params`) with Zod schemas.
 * Parsed values replace the raw request segment so downstream handlers receive
 * coerced and stripped payloads.
 */
export function validate(schemas) {
  return (req, _res, next) => {
    try {
      for (const segment of ['params', 'query', 'body']) {
        if (!schemas[segment]) continue;
        const result = schemas[segment].safeParse(req[segment]);
        if (!result.success) {
          const details = result.error.issues.map((i) => ({
            field: `${segment}${i.path.length ? '.' + i.path.join('.') : ''}`,
            message: i.message,
          }));
          return next(
            new ApiError(400, 'VALIDATION_ERROR', 'Input validation failed', details),
          );
        }
        req[segment] = result.data;
      }
      return next();
    } catch (err) {
      return next(err);
    }
  };
}
