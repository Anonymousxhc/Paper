import axios, { AxiosError } from 'axios';

export const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export const api = axios.create({
  baseURL: `${apiBase}/api`,
  withCredentials: false,
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem('akatsukix.token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err: AxiosError<{ message?: string }>) => {
    const msg = (err.response?.data as { message?: string } | undefined)?.message ?? err.message;
    return Promise.reject(new Error(msg));
  },
);
