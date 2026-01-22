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

export default function LoginPage() {
  const handleDiscordLogin = () => {
    // Discord OAuth URL (set these in your .env)
    const clientId = process.env.NEXT_PUBLIC_CLIENT_ID || "";
    const redirectUri = `${window.location.origin}/auth/callback`;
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
        <p style={styles.subtitle}>Dashboard Control Center</p>

        <button
          onClick={handleDiscordLogin}
          style={styles.button}
          onMouseEnter={(e) =>
            (e.currentTarget.style.backgroundColor = "#5a65ea")
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.backgroundColor = "#5865f2")
          }
        >
          🔐 Login with Discord
        </button>

        <p style={styles.note}>
          This dashboard requires Discord authentication.
        </p>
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
    background: "#0f0e11",
  } as const,
  card: {
    background: "#1e1f26",
    borderRadius: "12px",
    padding: "40px",
    textAlign: "center" as const,
    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.3)",
    width: "100%",
    maxWidth: "400px",
  } as const,
  title: {
    color: "#fff",
    fontSize: "28px",
    fontWeight: "bold",
    marginBottom: "8px",
    margin: "0 0 8px 0",
  } as const,
  subtitle: {
    color: "#b5bac1",
    fontSize: "14px",
    marginBottom: "30px",
    margin: "0 0 30px 0",
  } as const,
  button: {
    background: "#5865f2",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    padding: "12px 24px",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer",
    width: "100%",
    transition: "all 0.2s ease",
  } as const,
  note: {
    color: "#72767d",
    fontSize: "12px",
    marginTop: "20px",
    margin: "20px 0 0 0",
  } as const,
};
