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

                    const entries = Object.entries(value as Record<string, unknown>);
                    if (entries.length > 10) {
                        return false;
                    }

                    return entries.every(([key, url]) => {
                        if (typeof key !== "string" || typeof url !== "string") {
                            return false;
                        }
                        if (typeof url !== "string") {
                            return false;
                        }

                        return isURL(url, { protocols: ["http", "https"], require_protocol: true });
                    });
                },
            },
        });
    };
}