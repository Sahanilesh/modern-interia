import { AppError } from '../utils/AppError.js';

export const VALIDATION_MESSAGE = 'Please correct the highlighted fields.';

/**
 * Turns zod issues into the API's existing error shape:
 *   { field: 'first message for that field' }
 * Nested paths are joined with dots (e.g. "address.city"); issues on the whole
 * object (no path) are reported under "_root".
 */
function toDetails(issues, prefix) {
  const details = {};
  for (const issue of issues) {
    const key = issue.path.length ? issue.path.join('.') : '_root';
    const fullKey = prefix ? `${prefix}.${key}` : key;
    details[fullKey] ??= issue.message;
  }
  return details;
}

/**
 * Reusable request validation middleware.
 *
 *   router.get('/:id', validate({ params: idParamsSchema, query: listQuerySchema }), handler)
 *   router.post('/', validate({ body: createProjectSchema }), handler)
 *
 * Each part is parsed with its zod schema. On success the PARSED values
 * (trimmed, coerced, defaults applied, unknown keys removed or rejected,
 * depending on the schema) replace the raw input:
 *   - req.body and req.params are overwritten,
 *   - req.validated.{body,params,query} always holds the parsed values
 *     (Express 5 makes req.query read-only, so read queries from req.validated.query).
 * Handlers should only ever use these parsed values.
 *
 * On failure it throws a 400 AppError listing every invalid field. Body errors
 * are keyed by field name (matching the existing login error format); params
 * and query errors are prefixed ("params.id", "query.limit").
 */
export function validate({ body, params, query } = {}) {
  return (req, _res, next) => {
    const validated = {};
    let details = {};

    const run = (schema, input, prefix) => {
      if (!schema) return undefined;
      const result = schema.safeParse(input);
      if (!result.success) details = { ...details, ...toDetails(result.error.issues, prefix) };
      return result.data;
    };

    // Express 5 leaves req.body undefined when no JSON body was sent.
    validated.body = run(body, req.body ?? {}, '');
    validated.params = run(params, req.params ?? {}, 'params');
    validated.query = run(query, req.query ?? {}, 'query');

    if (Object.keys(details).length > 0) {
      throw new AppError(400, VALIDATION_MESSAGE, details);
    }

    if (body) req.body = validated.body;
    if (params) req.params = validated.params;
    req.validated = { ...req.validated, ...validated };
    next();
  };
}
