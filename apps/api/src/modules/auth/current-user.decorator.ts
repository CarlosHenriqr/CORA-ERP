import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { CurrentUser } from "./current-user";

export const GetCurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): CurrentUser | undefined => {
    const request = context.switchToHttp().getRequest<{ user?: CurrentUser }>();
    return request.user;
  }
);
