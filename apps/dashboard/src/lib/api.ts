// floverexstudiosdiscordbot
// 
// Copyright 2026 FlovereX Studios All Right Reserved
// 
// You are strictly prohibited from:
// 
// Copying or redistributing this code.
// Using this code in your own projects (private or commercial).
// Modifying this code and claiming it as your own.
// Permission to use this software is granted only to specific clients under a written contract.
// 
// To purchase a license or host this bot, contact FlovereX Studios at: hello@floverex.dev.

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
