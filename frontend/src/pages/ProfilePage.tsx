import { Button } from "@/components/ui/button";
import { EditProfileForm } from "@/features/users/EditProfileForm";
import { useUser } from "@/lib/auth";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router";

export function ProfilePage() {
    const { data: user, isLoading } = useUser();
    const navigate = useNavigate();

    if (isLoading || !user) {
        return null;
    }

    return (
        <div className="flex min-h-screen items-center justify-center px-4">
            <div className="w-full max-w-2xl space-y-6">
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="-ml-2 text-muted-foreground hover:text-foreground hover:cursor-pointer"
                    onClick={() => navigate('/dashboard')}
                >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                </Button>
                <div>
                    <h1 className="text-2xl font-bold">Profile Settings</h1>
                    <p className="text-muted-foreground">Manage your public profile and availability.</p>
                </div>
                <EditProfileForm user={user} />
            </div>
        </div>
    );
}