import { useNavigate } from "react-router";
import { useLogin, type LoginCredentials } from "../../lib/auth";
import { useForm, type SubmitHandler } from "react-hook-form";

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
        <form onSubmit={handleSubmit(onSubmit)}>
            <div>
                <label htmlFor="email">Email</label>
                <input
                    id="email"
                    type="text"
                    {...register('email', {
                        required: 'Email is required',
                    })}
                />
                {errors.email && <p>{errors.email.message}</p>}
            </div>

            <div>
                <label htmlFor="password">Password</label>
                <input
                    id="password"
                    type="password"
                    {...register('password', {
                        required: 'Password is required',
                    })}
                />
                {errors.password && <p>{errors.password.message}</p>}
            </div>

            {loginMutation.isError && (
                <p>
                    {loginMutation.error as Error 
                        ? loginMutation.error.message 
                        : 'An error occurred while logging in'}
                </p>
            )}

            <button type="submit" disabled={loginMutation.isPending}>
                {loginMutation.isPending ? 'Logging in...' : 'Log In'}
            </button>
        </form>
    )
}