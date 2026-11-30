import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../server.js";

const app = createApp();

test("GET /health should return 200", async () => {
    const response = await request(app).get("/health");

    assert.equal(response.status, 200);
    assert.equal(response.body.status, "success");
    assert.equal(response.body.message, "Server is running");

    assert.ok(
        response.body.deployedCommit === null ||
        typeof response.body.deployedCommit === "string"
    );
});

test("Unknown route should return 404", async () => {
    const response = await request(app).get("/unknown-route");

    assert.equal(response.status, 404);
    assert.equal(response.body.success, false);
    assert.equal(response.body.statusCode, 404);
    assert.equal(
        response.body.message,
        "Route not found: GET /unknown-route"
    );
});

test("POST request without Origin should return 403", async () => {
    const response = await request(app)
        .post("/api/auth/login");

    assert.equal(response.status, 403);
    assert.equal(response.body.success, false);
    assert.equal(response.body.message, "Invalid request origin");
});

test("POST request with invalid Origin should return 403", async () => {
    const response = await request(app)
        .post("/api/auth/login")
        .set("Origin", "https://malicious-site.com");

    assert.equal(response.status, 403);
    assert.equal(response.body.message, "Invalid request origin");
});

test("POST request with valid Origin should pass CSRF protection", async () => {
    const allowedOrigin = process.env.CLIENT_URL.split(",")[0].trim();

    const response = await request(app)
        .post("/api/auth/login")
        .set("Origin", allowedOrigin)
        .send({});

    assert.notEqual(response.status, 403);
});