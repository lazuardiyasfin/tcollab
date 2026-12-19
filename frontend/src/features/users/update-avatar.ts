import { api } from "@/lib/api-client";
import { AUTH_USER_KEY } from "@/lib/auth";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export function useUpdateAvatar() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (file: File) => {
            const formData = new FormData();
            formData.append('file', file);

            const response = await api.patch('/users/me/avatar', formData);

            return response;
        },
        onSuccess: (updatedUser) => {
            queryClient.setQueryData(AUTH_USER_KEY, updatedUser);
        },
    });
}

export function useDeleteAvatar() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async () => {
            const response = await api.delete('/users/me/avatar');
            return response;
        },
        onSuccess: (updatedUser) => {
            queryClient.setQueryData(AUTH_USER_KEY, updatedUser);
        },
    });
}