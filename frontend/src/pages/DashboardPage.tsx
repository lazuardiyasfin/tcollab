import { useNavigate } from "react-router";
import { useLogout, useUser } from "@/lib/auth";
import { Button } from "@/components/ui/button";

export function DashboardPage() {
    const { data: user } = useUser();
    const logout = useLogout();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout.mutate(undefined, {
            onSuccess: () => navigate('/login', { replace: true }),
        });
    };

    return (
        <div>
            <h1>Welcome, {user?.fullName}</h1>
            
            <Button
                onClick={() => navigate('/profile')}
                variant="outline"
            >
                Edit Profile
            </Button>
            <Button
                onClick={handleLogout}
                disabled={logout.isPending}
                variant="outline"
            >
                {logout.isPending ? 'Logging out...' : 'Log out'}
            </Button>
        </div>
    );
}