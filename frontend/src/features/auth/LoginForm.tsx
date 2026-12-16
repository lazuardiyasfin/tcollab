import { useNavigate } from "react-router";
import { useLogin, type LoginCredentials } from "../../lib/auth";
import { useForm, type SubmitHandler } from "react-hook-form";
import {
    Card,
    CardContent,
} from '@/components/ui/card';
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function LoginForm() {
    const navigate = useNavigate();
    const loginMutation = useLogin();

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginCredentials>();

    const onSubmit: SubmitHandler<LoginCredentials> = (data) => {
        loginMutation.mutate(data, {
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