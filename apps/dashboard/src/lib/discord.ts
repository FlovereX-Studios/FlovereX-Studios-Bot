import { loadConfig } from "@flowerex/shared-config";

const DISCORD_API_BASE = "https://discord.com/api";

interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  scope: string;
}

export interface DiscordUser {
  id: string;
  username: string;
  discriminator?: string;
  global_name?: string;
  avatar: string | null;
}

const config = loadConfig();

export async function exchangeCodeForToken(code: string) {
  if (
    !config.clientId ||
    !config.discordClientSecret ||
    !config.discordRedirectUri
  ) {
    throw new Error("Discord OAuth is not fully configured.");
  }

  const data = new URLSearchParams({
    client_id: config.clientId,
    client_secret: config.discordClientSecret,
    grant_type: "authorization_code",
    code,
    redirect_uri: config.discordRedirectUri,
  });

  const response = await fetch(`${DISCORD_API_BASE}/oauth2/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: data,
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Failed to exchange code: ${response.status} ${errorBody}`);
  }

  const json = (await response.json()) as TokenResponse;
  return json;
}

export async function fetchDiscordUser(token: string) {
  const response = await fetch(`${DISCORD_API_BASE}/users/@me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Failed to fetch user: ${response.status} ${errorBody}`);
  }

  const user = (await response.json()) as DiscordUser;
  return user;
}
