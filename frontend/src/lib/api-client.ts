import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { config } from "../config/env";

function authRequestInterceptor(config: InternalAxiosRequestConfig) {
    if (config.headers) {
        config.headers.Accept = 'application/json';
    }

    config.withCredentials = true;

    return config;
}

export const api = axios.create({
    baseURL: config.api.baseUrl,
});

interface RetryableConfig extends InternalAxiosRequestConfig {
    _retry?: boolean;
}

let refreshPromise: Promise<unknown> | null = null;

function getErrorMessage(error: AxiosError<{ message?: string | string[] }>): string {
    const rawMessage = error.response?.data?.message;
    if (Array.isArray(rawMessage)) {
        return rawMessage[0];
    }
    return rawMessage || error.message || "An unexpected error occurred";
}

function refreshToken() {
    refreshPromise ??= api.post('/auth/refresh').finally(() => {
        refreshPromise = null;
    });
    return refreshPromise;
}

api.interceptors.request.use(authRequestInterceptor);
api.interceptors.response.use(
    (response) => response.data,
    async (error) => {
        const failedRequest = error.config as RetryableConfig;

        const canRefresh = 
            error.response?.status === 401 && 
            failedRequest &&
            !failedRequest._retry &&
            !failedRequest.url?.includes('/auth/refresh') && 
            !failedRequest.url?.includes('/auth/login') && 
            !failedRequest.url?.includes('/auth/register');

        if (!canRefresh) {
            throw new Error(getErrorMessage(error));
        }

        failedRequest._retry = true;

        await refreshToken();
        return api.request(failedRequest);
    }
);