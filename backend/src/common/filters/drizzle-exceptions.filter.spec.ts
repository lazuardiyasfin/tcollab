import { ArgumentsHost, HttpStatus, Logger } from "@nestjs/common";
import { DrizzleExceptionFilter } from "./drizzle-exceptions.filter.js";
import { DrizzleQueryError } from "drizzle-orm/errors";
import { DatabaseError } from "pg";

describe('DrizzleExceptionsFilter', () => {
    let filter: DrizzleExceptionFilter;

    const mockJson = vi.fn();
    const mockStatus = vi.fn().mockReturnValue({ json: mockJson });
    const mockHost = {
        switchToHttp: () => ({
            getResponse: () => ({ status: mockStatus }),
        }),
    } as unknown as ArgumentsHost;

    function createDrizzleDbError(code: string): DrizzleQueryError {
        const dbError = new DatabaseError('db error', 0, 'error');
        dbError.code = code;
        return new DrizzleQueryError('SELECT 1', [], dbError);
    }

    beforeEach(async () => {
        vi.clearAllMocks();
        vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
        vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
        filter = new DrizzleExceptionFilter();
    });

    it.each([
        ['23505', HttpStatus.CONFLICT, 'Conflict', 'A record with this value already exists.'],
        ['23503', HttpStatus.BAD_REQUEST, 'Bad Request', 'Referenced record does not exist.'],
        ['23502', HttpStatus.BAD_REQUEST, 'Bad Request', 'A required field is missing.'],
        ['23514', HttpStatus.BAD_REQUEST, 'Bad Request', 'Value violates database constraint rules.'],
        ['22P02', HttpStatus.BAD_REQUEST, 'Bad Request', 'Invalid input format.'],
        ['22001', HttpStatus.BAD_REQUEST, 'Bad Request', 'Input value is too long.'],
    ])('maps Postgres error %s to %i %s', (code, status, error, message) => {
        const exception = createDrizzleDbError(code);

        filter.catch(exception, mockHost);

        expect(mockStatus).toHaveBeenCalledWith(status);
        expect(mockJson).toHaveBeenCalledWith({
            statusCode: status,
            message,
            error,
        });
    });

    it('maps unmapped DatabaseError codes to 500', () => {
        const exception = createDrizzleDbError('42P01');

        filter.catch(exception, mockHost);

        expect(mockStatus).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
        expect(mockJson).toHaveBeenCalledWith({
            statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
            message: 'Internal server error',
            error: 'Internal Server Error',
        });
    });

    it('maps non-DatabaseError causes to 500', () => {
        const exception = new DrizzleQueryError('SELECT 1', [], new Error('Some other error'));

        filter.catch(exception, mockHost);

        expect(mockStatus).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
        expect(mockJson).toHaveBeenCalledWith({
            statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
            message: 'Internal server error',
            error: 'Internal Server Error',
        });
    });
});