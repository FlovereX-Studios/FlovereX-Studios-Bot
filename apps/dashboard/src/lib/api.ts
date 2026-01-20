import axios, { AxiosRequestHeaders } from "axios";
import { loadConfig } from "@flowerex/shared-config";

const config = loadConfig();

const baseURL =
  config.apiBaseUrl ||
  (config.apiPort ? `http://localhost:${config.apiPort}` : undefined);

if (!baseURL) {
  // eslint-disable-next-line no-console
  console.warn(
    "Dashboard API client missing API_BASE_URL; set one in the environment."
  );
}

export const api = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((request) => {
  const token = config.apiServiceToken || process.env.API_SERVICE_TOKEN;
  if (token) {
    const headers = (request.headers ?? {}) as AxiosRequestHeaders;
    headers.authorization = `Bearer ${token}`;
    request.headers = headers;
  }
  return request;
});
