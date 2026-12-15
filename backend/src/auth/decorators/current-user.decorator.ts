import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { ActiveUser } from "../interfaces/active-user.interface.js";

export const CurrentUser = createParamDecorator(
    (data: unknown, ctx: ExecutionContext): ActiveUser => {
        const request = ctx.switchToHttp().getRequest();
        return request.user;
    },
);