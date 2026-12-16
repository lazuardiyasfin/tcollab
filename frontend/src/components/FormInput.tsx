import type { FieldError, UseFormRegisterReturn } from "react-hook-form";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import type React from "react";

interface FormInputProps extends React.ComponentProps<'input'>{
    id: string;
    label: string;
    registration: UseFormRegisterReturn;
    error?: FieldError;
}

export function FormInput({
    id,
    label,
    registration,
    error,
    ...props
}: Readonly<FormInputProps>) {
    return (
        <div className="space-y-2">
            <Label htmlFor={id}>{label}</Label>
            <Input
                id={id}
                {...registration}
                {...props}
                className="focus-visible:ring-blue-600"
            />
            {error && <p className="text-sm text-destructive"> {error.message} </p>}
        </div>
    );
}