import { useRegister, type RegisterCredentials } from "../../lib/auth";
import { useForm, type SubmitHandler } from "react-hook-form";
import {
    Card,
    CardContent,
} from '@/components/ui/card';
import { Button } from "@/components/ui/button";
import { FormInput } from "@/components/FormInput";

interface RegisterFormProps {
    onSuccess?: () => void;
}

interface RegisterFormValues extends RegisterCredentials {
    confirmPassword: string;
}

export function RegisterForm({ onSuccess }: Readonly<RegisterFormProps>) {
    const registerMutation = useRegister();

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<RegisterFormValues>();

    const onSubmit: SubmitHandler<RegisterFormValues> = (data) => {
        registerMutation.mutate({
            email: data.email,
            fullName: data.fullName,
            password: data.password,
        },
            {
                onSuccess: () => onSuccess?.(),
            });
    };

    return (
        <Card>
            <form onSubmit={handleSubmit(onSubmit)}>
                <CardContent className="space-y-4">
                    <FormInput
                        id="email"
                        label="Email"
                        type="email"
                        registration={register('email', { required: 'Email is required' })}
                        error={errors.email}
                    />

                    <FormInput
                        id="fullName"
                        label="Full Name"
                        type="text"
                        registration={register('fullName', { required: 'Full name is required' })}
                        error={errors.fullName}
                    />

                    <FormInput
                        id="password"
                        label="Password"
                        type="password"
                        registration={register('password', { required: 'Password is required' })}
                        error={errors.password}
                    />

                    <FormInput
                        id="confirmPassword"
                        label="Confirm Password"
                        type="password"
                        registration={register('confirmPassword', {
                            required: 'Please confirm your password',
                            validate: (value, formValues) =>
                                value === formValues.password || 'Passwords do not match',
                        })}
                        error={errors.confirmPassword}
                    />

                    {registerMutation.isError && (
                        <p className="text-sm text-destructive">
                            {registerMutation.error as Error
                                ? registerMutation.error.message
                                : 'An error occurred while registering'}
                        </p>
                    )}

                    <Button
                        type="submit"
                        className="w-full bg-blue-600"
                        disabled={registerMutation.isPending}
                    >
                        {registerMutation.isPending ? 'Creating account...' : 'Register'}
                    </Button>
                </CardContent>
            </form>
        </Card>
    )
}