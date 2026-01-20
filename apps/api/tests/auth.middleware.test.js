const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const request = require("supertest");

const { createAuthMiddleware } = require("../src/middleware/auth");

function buildApp(expectedToken, options) {
  const app = express();
  app.use(createAuthMiddleware(expectedToken, options));
  app.get("/protected", (req, res) => {
    res.json({ ok: true });
  });
  return app;
}

const TOKEN = "test-token";

test("auth middleware rejects missing bearer header", async () => {
  const app = buildApp(TOKEN);
  const response = await request(app).get("/protected");

  assert.equal(response.statusCode, 401);
  assert.deepEqual(response.body, { error: "Missing bearer token." });
});

test("auth middleware rejects invalid token", async () => {
  const app = buildApp(TOKEN);
  const response = await request(app)
    .get("/protected")
    .set("Authorization", "Bearer wrong-token");

  assert.equal(response.statusCode, 401);
  assert.deepEqual(response.body, { error: "Invalid token." });
});

test("auth middleware allows valid token", async () => {
  const app = buildApp(TOKEN);
  const response = await request(app)
    .get("/protected")
    .set("Authorization", `Bearer ${TOKEN}`);

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body, { ok: true });
});

test("auth middleware can allow missing token in development", async () => {
  const app = buildApp(null, { allowMissingToken: true });
  const response = await request(app).get("/protected");

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body, { ok: true });
});
