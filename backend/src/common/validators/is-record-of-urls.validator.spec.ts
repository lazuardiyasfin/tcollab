import { validate } from "class-validator";
import { isRecordOfUrls } from "./is-record-of-urls.validator.js";

class TestDto {
    @isRecordOfUrls()
    socialLinks: unknown;
}

const validateValue = async (value: unknown) => {
    const dto = new TestDto();
    dto.socialLinks = value;
    return validate(dto);
}

describe('isRecordOfUrls', () => {
    it('accepts valid http and https URLs', async () => {
        const validUrls = {
            facebook: 'https://www.facebook.com/user',
            twitter: 'http://twitter.com/user',
            linkedin: 'https://linkedin.com/in/user',
        };

        const errors = await validateValue(validUrls);
        expect(errors.length).toBe(0);
    });

    it('accepts an empty object', async () => {
        const errors = await validateValue({});
        expect(errors.length).toBe(0);
    });

    it('rejects null, non-object, or array values', async () => {
        const invalidValues = [null, 'string', 123, [], true, undefined];

        for (const value of invalidValues) {
            const errors = await validateValue(value);
            expect(errors.length).toBeGreaterThan(0);
        }
    });

    it('rejects objects with more than 10 entries', async () => {
        const tooManyUrls = Object.fromEntries(
            Array.from({ length: 11 }, (_, i) => [`url${i}`, `https://example.com/${i}`])
        );

        const errors = await validateValue(tooManyUrls);
        expect(errors.length).toBeGreaterThan(0);
    });

    it('rejects non-string values in the object', async () => {
        const invalidUrls = {
            facebook: 'https://www.facebook.com/user',
            twitter: 12345,
            linkedin: true,
        };

        const errors = await validateValue(invalidUrls);
        expect(errors.length).toBeGreaterThan(0);
    });

    it('rejects invalid URLs', async () => {
        const invalidUrls = {
            facebook: 'not-a-url',
            twitter: 'ftp://twitter.com/user',
            linkedin: 'http:/linkedin.com/in/user',
        };

        for (const value in invalidUrls) {
            const errors = await validateValue(value);
            expect(errors.length).toBeGreaterThan(0);
        }
    });
});