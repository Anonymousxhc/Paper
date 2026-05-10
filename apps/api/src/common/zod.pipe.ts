import { BadRequestException, createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { ZodTypeAny } from 'zod';

/**
 * Decorator that validates and parses the request body with a Zod schema.
 * Usage: `method(@ZodBody(mySchema) body: z.infer<typeof mySchema>)`
 */
export const ZodBody = (schema: ZodTypeAny) =>
  createParamDecorator((_: unknown, ctx: ExecutionContext) => {
    const req = ctx.switchToHttp().getRequest<{ body: unknown }>();
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const first = parsed.error.errors[0];
      throw new BadRequestException(first ? `${first.path.join('.')}: ${first.message}` : 'Invalid request body');
    }
    return parsed.data;
  })();
