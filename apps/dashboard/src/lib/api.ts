import axios, { AxiosRequestHeaders } from "axios";

// Use environment variables directly to avoid config validation issues in dev
const baseURL =
  process.env.API_BASE_URL ||
  (process.env.API_PORT
    ? `http://localhost:${process.env.API_PORT}`
    : "http://localhost:3001");

const apiServiceToken = process.env.API_SERVICE_TOKEN;

if (!baseURL) {
  // eslint-disable-next-line no-console
  console.warn(
    "Dashboard API client missing API_BASE_URL; set one in the environment.",
  );
}

export const api = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((request) => {
  const token = apiServiceToken;
  if (token) {
    const headers = (request.headers ?? {}) as AxiosRequestHeaders;
    headers.authorization = `Bearer ${token}`;
    request.headers = headers;
  }
  return request;
});
