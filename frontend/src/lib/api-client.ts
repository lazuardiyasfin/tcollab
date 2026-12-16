import axios, { type InternalAxiosRequestConfig } from "axios";
import { config } from "../config/env";

function authRequestInterceptor(config: InternalAxiosRequestConfig) {
    if (config.headers) {
        config.headers.Accept = 'application/json';
    }

    const token = localStorage.getItem('accessToken');
    if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
}

export const api = axios.create({
    baseURL: config.api.baseUrl,
});

api.interceptors.request.use(authRequestInterceptor);
api.interceptors.response.use(
    (response) => response.data,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('accessToken');
        }

        const rawMessage = error.response?.data?.message;

        const formattedMessage = Array.isArray(rawMessage)
            ? rawMessage[0]
            : rawMessage || error.message || "An unexpected error occurred";

        return Promise.reject(new Error(formattedMessage));
    }
);