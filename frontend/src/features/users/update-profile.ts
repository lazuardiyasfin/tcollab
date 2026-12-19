import { api } from "@/lib/api-client";
import { AUTH_USER_KEY } from "@/lib/auth";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export interface UpdateProfilePayload {
    fullName?: string;
    bio?: string | null;
    phoneNumber?: string | null;
    skills?: string[];
    socialLinks?: Record<string, string>;
    isOpenToTeam?: boolean;
}

export function useUpdateProfile() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (payload: UpdateProfilePayload) => {
            const response = await api.patch('/users/me', payload);
            return response;
        },
        onSuccess: (updatedUser) => {
            queryClient.setQueryData(AUTH_USER_KEY, updatedUser);
        },
    });
}