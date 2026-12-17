import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { LoginForm } from "../features/auth/LoginForm";
import { RegisterForm } from "../features/auth/RegisterForm";
import coverImg from "@/assets/authpage-cover.webp"
import { Navigate, useLocation, useNavigate } from "react-router";
import { useUser } from "@/lib/auth";

export function AuthPage() {
    const { data: user, isLoading } = useUser();
    const location = useLocation();
    const navigate = useNavigate();

    const tab = location.pathname === '/register' ? 'register' : 'login';
    const from = (location.state as { from?: string })?.from || '/dashboard';

    if (isLoading) {
        return null;
    }

    if (user) {
        return <Navigate to={from} replace />;
    }

    const handleTabChange = (value: 'register' | 'login') => {
        void navigate(`/${value}`, { state: location.state, replace: true });
    };

    const handleSuccess = () => {
        void navigate(from, { replace: true });
    }

    return (
        <main className="flex flex-col min-h-svh lg:grid lg:grid-cols-2 lg:h-svh">
            <div className="relative h-36 w-full overflow-hidden bg-slate-950 lg:hidden">
                <img
                    src={coverImg}
                    alt="cover"
                    className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/30 to-black/20" />

                <a href="/">
                    <span className="absolute bottom-4 left-6 text-lg font-bold tracking-tight text-white">
                        tcollab
                    </span>
                </a>
            </div>

            <div className="relative hidden text-white lg:flex lg:flex-col lg:justify-between lg:p-10">
                <img
                    src={coverImg}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                />

                <a
                    href="/"
                    className="relative z-10 inline-flex items-center gap-2 text-lg font-bold tracking-tight"
                >
                    <span>tcollab</span>
                </a>


                <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/30 to-black/40" />

                <div className="relative z-10">
                    <p className="text-4xl font-bold leading-snug">
                        Great Things Start with Collaboration
                    </p>
                    <p className="text-base font-normal leading-snug text-white/80 mt-2">
                        Team up with the right people for your projects and competitions.
                    </p>
                </div>

            </div>

            <div className="flex flex-col items-center px-6 pt-8 pb-12 sm:px-8 sm:pt-10 lg:overflow-y-auto lg:px-8 lg:pt-[18vh]">
                <div className="w-full max-w-md">
                    <h2 className="text-2xl font-bold text-slate-800 text-center">
                        {tab === 'login' ? 'Hello there, welcome back!' : 'Create an account'}
                    </h2>

                    <Tabs
                        value={tab}
                        onValueChange={(value) => handleTabChange(value as 'register' | 'login')}
                        className="w-full max-w-md my-4 mx-auto"
                    >
                        <TabsList className="w-full">
                            <TabsTrigger value="login">Log In</TabsTrigger>
                            <TabsTrigger value="register">Register</TabsTrigger>
                        </TabsList>

                        <TabsContent value="login">
                            <LoginForm onSuccess={handleSuccess} />
                        </TabsContent>

                        <TabsContent value="register">
                            <RegisterForm onSuccess={handleSuccess} />
                        </TabsContent>
                    </Tabs>
                </div>
            </div>

        </main>
    )
}