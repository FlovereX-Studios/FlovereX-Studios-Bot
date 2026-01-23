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

"use client";

export default function RootPage() {
  const handleDiscordLogin = () => {
    const clientId = process.env.NEXT_PUBLIC_CLIENT_ID || "";
    const redirectUri = `${typeof window !== "undefined" ? window.location.origin : ""}/auth/callback`;
    const scope = "identify guilds";

    if (!clientId) {
      alert("Discord OAuth not configured. Set NEXT_PUBLIC_CLIENT_ID in .env");
      return;
    }

    const oauthUrl = `https://discord.com/api/oauth2/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scope)}`;
    window.location.href = oauthUrl;
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.title}>FlovereX Studios</h1>
        <p style={styles.subtitle}>Control Center</p>

        <button
          onClick={handleDiscordLogin}
          style={styles.button}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = "#ffffff";
            e.currentTarget.style.color = "#0a0a0a";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = "transparent";
            e.currentTarget.style.color = "#ffffff";
          }}
        >
          Sign in with Discord
        </button>

        <p style={styles.note}>Authentication required to access dashboard</p>
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "100vh",
    background: "#0a0a0a",
  } as const,
  card: {
    background: "#141414",
    border: "1px solid #1f1f1f",
    borderRadius: "8px",
    padding: "48px",
    textAlign: "center" as const,
    width: "100%",
    maxWidth: "420px",
  } as const,
  title: {
    color: "#ffffff",
    fontSize: "24px",
    fontWeight: "700",
    marginBottom: "4px",
    margin: "0 0 4px 0",
    letterSpacing: "-0.02em",
  } as const,
  subtitle: {
    color: "#6b7280",
    fontSize: "14px",
    marginBottom: "32px",
    margin: "0 0 32px 0",
    fontWeight: "400",
  } as const,
  button: {
    background: "transparent",
    color: "#ffffff",
    border: "1px solid #2a2a2a",
    borderRadius: "6px",
    padding: "12px 24px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    width: "100%",
    transition: "all 0.2s ease",
  } as const,
  note: {
    color: "#6b7280",
    fontSize: "13px",
    marginTop: "24px",
    margin: "24px 0 0 0",
  } as const,
};
