import { isURL, registerDecorator, ValidationOptions } from "class-validator";

export function isRecordOfUrls(validationOptions?: ValidationOptions) {
    return function (object: object, propertyName: string) {
        registerDecorator({
            name: "isRecordOfUrls",
            target: object.constructor,
            propertyName: propertyName,
            options: {
                message: `Each social link must be a valid HTTP or HTTPS URL`,
                ...validationOptions,
            },
            validator: {
                validate(value: unknown) {
                    if (typeof value !== "object" || value === null || Array.isArray(value)) {
                        return false;
                    }

                    const urls = Object.values(value as Record<string, unknown>);
                    if (urls.length > 10) {
                        return false;
                    }

                    return urls.every(
                        (url) =>
                            typeof url === 'string' &&
                            isURL(url, { protocols: ['http', 'https'], require_protocol: true }),
                    );
                },
            },
        });
    };
}
