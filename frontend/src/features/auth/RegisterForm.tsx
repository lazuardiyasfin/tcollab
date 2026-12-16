import { useNavigate } from "react-router";
import { useRegister, type RegisterCredentials } from "../../lib/auth";
import { useForm, type SubmitHandler } from "react-hook-form";
import {
    Card,
    CardContent,
} from '@/components/ui/card';
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface RegisterFormValues extends RegisterCredentials {
    confirmPassword: string;
}

export function RegisterForm() {
    const navigate = useNavigate();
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
                onSuccess: () => {
                    navigate('/dashboard');
                },
            });
    };

    return (
        <Card>
            <form onSubmit={handleSubmit(onSubmit)}>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                            id="email"
                            type="text"
                            {...register('email', {
                                required: 'Email is required',
                            })}
                            className="focus-visible:ring-blue-600"
                        />
                        {errors.email && (
                            <p className="text-sm text-destructive">
                                {errors.email.message}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="fullName">Full Name</Label>
                        <Input
                            id="fullName"
                            type="text"
                            {...register('fullName', {
                                required: 'Full name is required',
                            })}
                            className="focus-visible:ring-blue-600"
                        />
                        {errors.fullName && (
                            <p className="text-sm text-destructive">
                                {errors.fullName.message}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <Input
                            id="password"
                            type="password"
                            {...register('password', {
                                required: 'Password is required',
                            })}
                            className="focus-visible:ring-blue-600"
                        />
                        {errors.password && (
                            <p className="text-sm text-destructive">
                                {errors.password.message}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="confirmPassword">Confirm Password</Label>
                        <Input
                            id="confirmPassword"
                            type="password"
                            {...register('confirmPassword', {
                                required: 'Please confirm your password',
                                validate: (value, formValues) =>
                                    value === formValues.password || 'Passwords do not match',
                            })}
                            className="focus-visible:ring-blue-600"
                        />
                        {errors.confirmPassword && (
                            <p className="text-sm text-destructive">
                                {errors.confirmPassword.message}
                            </p>
                        )}
                    </div>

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