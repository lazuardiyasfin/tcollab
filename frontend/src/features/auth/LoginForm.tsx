import { useLogin, type LoginCredentials } from "../../lib/auth";
import { useForm, type SubmitHandler } from "react-hook-form";
import {
    Card,
    CardContent,
} from '@/components/ui/card';
import { Button } from "@/components/ui/button";
import { FormInput } from "@/components/FormInput";

interface LoginFormProps {
    onSuccess?: () => void;
}

export function LoginForm({ onSuccess }: Readonly<LoginFormProps>) {
    const loginMutation = useLogin();

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginCredentials>();

    const onSubmit: SubmitHandler<LoginCredentials> = (data) => {
        loginMutation.mutate(data, {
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
                        id="password"
                        label="Password"
                        type="password"
                        registration={register('password', { required: 'Password is required' })}
                        error={errors.password}
                    />

                    {loginMutation.isError && (
                        <p className="text-sm text-destructive">
                            {loginMutation.error as Error
                                ? loginMutation.error.message
                                : 'An error occurred while logging in'}
                        </p>
                    )}

                    <Button
                        type="submit"
                        className="w-full bg-blue-600 "
                        disabled={loginMutation.isPending}
                    >
                        {loginMutation.isPending ? 'Logging in...' : 'Log In'}
                    </Button>
                </CardContent>
            </form>
        </Card>
    )
}