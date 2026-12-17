import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api-client";
import { Navigate, Outlet, useLocation } from "react-router";

export interface User {
    id: number;
    email: string;
    fullName: string;
    profilePicturePath?: string;
    bio?: string;
    phoneNumber?: string;
    skills?: string[];
    socialLinks?: Record<string, string>;
    isOpenToTeam?: boolean;
}

export interface LoginCredentials {
    email: string;
    password: string;
}

export interface RegisterCredentials {
    email: string;
    fullName: string;
    password: string;
}

export const AUTH_USER_KEY = ['auth', 'user'] as const;

export function useUser() {
    return useQuery({
        queryKey: AUTH_USER_KEY,
        queryFn: () => api.get<never, User>('/users/me'),
        retry: false,
        staleTime: 5 * 60 * 1000,
    });
}

export function useRegister() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (credentials: RegisterCredentials) =>
            api.post<never, { user: User }>('/auth/register', credentials),
        onSuccess: (data) => {
            queryClient.setQueryData(AUTH_USER_KEY, data.user);
        }
    });
}

export function useLogin() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (credentials: LoginCredentials) =>
            api.post<never, { user: User }>('/auth/login', credentials),
        onSuccess: (data) => {
            queryClient.setQueryData(AUTH_USER_KEY, data.user);
        }
    });
}

export function useLogout() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => api.post('/auth/logout'),
        onSuccess: () => {
            queryClient.setQueryData(AUTH_USER_KEY, null);
            queryClient.removeQueries({ queryKey: AUTH_USER_KEY });
        }
    });
}

export function ProtectedRoute() {
    const { data: user } = useUser();
    const location = useLocation();

    if (!user) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    return <Outlet />;
}