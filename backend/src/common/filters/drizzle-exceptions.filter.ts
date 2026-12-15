import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus, Logger } from "@nestjs/common";
import { DrizzleQueryError } from "drizzle-orm";
import { DatabaseError } from "pg";
import { Response } from "express";

@Catch(DrizzleQueryError)
export class DrizzleExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(DrizzleExceptionFilter.name);

    catch(exception: DrizzleQueryError, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();

        const { status, message, error } = this.mapDrizzleError(exception);

        if (status >= 500) {
            this.logger.error(
                `Database error: ${exception.message}`,
                exception.cause instanceof Error ? exception.cause.stack : exception.stack,
            );
        } else {
            this.logger.warn(`Database constraint (${status}): ${message}`);
        }

        response.status(status).json({
            statusCode: status,
            message,
            error,
        });
    }

    private mapDrizzleError(exception: DrizzleQueryError): {
        status: number;
        message: string;
        error: string;
    } {
        if (!(exception.cause instanceof DatabaseError)) {
            return {
                status: HttpStatus.INTERNAL_SERVER_ERROR,
                message: 'Internal server error',
                error: 'Internal Server Error',
            };
        }

        switch (exception.cause.code) {
            case '23505': // unique_violation
                return {
                    status: HttpStatus.CONFLICT,
                    message: 'A record with this value already exists.',
                    error: 'Conflict',
                };
            case '23503': // foreign_key_violation
                return {
                    status: HttpStatus.BAD_REQUEST,
                    message: 'Referenced record does not exist.',
                    error: 'Bad Request',
                };
            case '23502': // not_null_violation
                return {
                    status: HttpStatus.BAD_REQUEST,
                    message: 'A required field is missing.',
                    error: 'Bad Request',
                };
            case '23514': // check_violation
                return {
                    status: HttpStatus.BAD_REQUEST,
                    message: 'Value violates database constraint rules.',
                    error: 'Bad Request',
                };
            case '22P02': // invalid_text_representation
                return {
                    status: HttpStatus.BAD_REQUEST,
                    message: 'Invalid input format.',
                    error: 'Bad Request',
                };
            case '22001': // string_data_right_truncation
                return {
                    status: HttpStatus.BAD_REQUEST,
                    message: 'Input value is too long.',
                    error: 'Bad Request',
                };
            default:
                return {
                    status: HttpStatus.INTERNAL_SERVER_ERROR,
                    message: 'Internal server error',
                    error: 'Internal Server Error',
                };
        }
    }
}