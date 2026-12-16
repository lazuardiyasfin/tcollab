import { useNavigate } from "react-router";
import { useRegister, type RegisterCredentials } from "../../lib/auth";
import { useForm, type SubmitHandler } from "react-hook-form";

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

    const onSubmit: SubmitHandler<RegisterFormValues> = ({ confirmPassword, ...credentials }) => {
        registerMutation.mutate(credentials, {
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
                <label htmlFor="fullName">Full Name</label>
                <input 
                    id="fullName"
                    type="text"
                    {...register('fullName', {
                        required: 'Full name is required',
                    })}
                />
                {errors.fullName && <p>{errors.fullName.message}</p>}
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

            <div>
                <label htmlFor="confirmPassword">Confirm Password</label>
                <input
                    id="confirmPassword"
                    type="password"
                    {...register('confirmPassword', {
                        required: 'Please confirm your password',
                        validate: (value, formValues) =>
                            value === formValues.password || 'Passwords do not match',
                    })}
                />
                {errors.confirmPassword && <p>{errors.confirmPassword.message}</p>}
            </div>

            {registerMutation.isError && (
                <p>
                    {registerMutation.error as Error 
                        ? registerMutation.error.message 
                        : 'An error occurred while registering'}
                </p>
            )}

            <button type="submit" disabled={registerMutation.isPending}>
                {registerMutation.isPending ? 'Creating account...' : 'Register'}
            </button>
        </form>
    )
}