import { useMutation } from "@tanstack/react-query";
import { api } from "./api-client";

export interface User {
    id: string;
    email: string;
    fullName: string;
}

export interface AuthResponse {
    accessToken: string;
    refreshToken: string;
    user: User;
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

export function useRegister() {
    return useMutation({
        mutationFn: (credentials: RegisterCredentials) =>
            api.post<never, AuthResponse>('/auth/register', credentials),
        onSuccess: (data) => {
            localStorage.setItem('accessToken', data.accessToken);
            localStorage.setItem('refreshToken', data.refreshToken);
        }
    });
}

export function useLogin() {
    return useMutation({
        mutationFn: (credentials: LoginCredentials) =>
            api.post<never, AuthResponse>('/auth/login', credentials),
        onSuccess: (data) => {
            localStorage.setItem('accessToken', data.accessToken);
            localStorage.setItem('refreshToken', data.refreshToken);
        }
    });
}


