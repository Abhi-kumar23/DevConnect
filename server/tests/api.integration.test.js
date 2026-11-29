import test, { after, afterEach, before } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import request from "supertest";

import { createApp } from "../server.js";
import User from "../models/User.js";
import Post from "../models/Post.js";
import Comment from "../models/Comment.js";
import Like from "../models/Like.js";

const app = createApp();
const origin = process.env.CLIENT_URL;

let mongoServer;
let userNumber = 0;

const createUser = async (overrides = {}) => {
  userNumber += 1;

  return User.create({
    firstName: "Test",
    lastName: "User",
    email: `user-${Date.now()}-${userNumber}@example.com`,
    password: "password123",
    isEmailVerified: true,
    ...overrides,
  });
};

const authCookie = (userId) => {
  const token = jwt.sign(
    { _id: userId },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: "15m" }
  );

  return `accessToken=${token}`;
};

before(async () => {
  mongoServer = await MongoMemoryReplSet.create({
    binary: { version: "7.0.14" },
    replSet: { count: 1, storageEngine: "wiredTiger" },
  });

  await mongoose.connect(mongoServer.getUri("devconnect-test"));
});

afterEach(async () => {
  await Promise.all(
    Object.values(mongoose.connection.collections).map((collection) =>
      collection.deleteMany({})
    )
  );
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

test("login succeeds for a verified user", async () => {
  const user = await createUser({ email: "login-success@example.com" });

  const response = await request(app)
    .post("/api/auth/login")
    .set("Origin", origin)
    .send({ email: user.email, password: "password123" });

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.data.user.email, user.email);
  assert.ok(
    response.headers["set-cookie"].some((cookie) =>
      cookie.startsWith("accessToken=")
    )
  );
});

test("login rejects invalid credentials", async () => {
  const user = await createUser({ email: "invalid-password@example.com" });

  const response = await request(app)
    .post("/api/auth/login")
    .set("Origin", origin)
    .send({ email: user.email, password: "wrong-password" });

  assert.equal(response.status, 401);
  assert.equal(response.body.message, "Invalid email or password");
});

test("login requires email and password", async () => {
  const response = await request(app)
    .post("/api/auth/login")
    .set("Origin", origin)
    .send({});

  assert.equal(response.status, 400);
  assert.equal(response.body.message, "Email and password are required");
});

test("protected feed rejects unauthenticated requests", async () => {
  const response = await request(app).get("/api/posts/feed");

  assert.equal(response.status, 401);
  assert.equal(response.body.message, "Unauthorized request");
});

test("authenticated user creates a post", async () => {
  const user = await createUser();

  const response = await request(app)
    .post("/api/posts")
    .set("Origin", origin)
    .set("Cookie", authCookie(user._id))
    .send({
      content: "My first integration-tested post",
      visibility: "public",
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.data.content, "My first integration-tested post");
  assert.equal(response.body.data.likesCount, 0);
  assert.equal(response.body.data.commentsCount, 0);
});

test("post creation rejects an invalid visibility value", async () => {
  const user = await createUser();

  const response = await request(app)
    .post("/api/posts")
    .set("Origin", origin)
    .set("Cookie", authCookie(user._id))
    .send({ content: "Invalid visibility", visibility: "private" });

  assert.equal(response.status, 400);
  assert.equal(response.body.message, "Visibility must be public or connections");
});

test("feed rejects invalid pagination", async () => {
  const user = await createUser();

  const response = await request(app)
    .get("/api/posts/feed?page=0")
    .set("Cookie", authCookie(user._id));

  assert.equal(response.status, 422);
  assert.equal(response.body.message, "Request validation failed");
});

test("only the post owner can delete a post", async () => {
  const owner = await createUser();
  const otherUser = await createUser();
  const post = await Post.create({
    user: owner._id,
    content: "Only owner can delete this",
  });

  const response = await request(app)
    .delete(`/api/posts/${post._id}`)
    .set("Origin", origin)
    .set("Cookie", authCookie(otherUser._id));

  assert.equal(response.status, 404);
  assert.equal(response.body.message, "Post not found or not owned by you");
});

test("post deletion removes related comments and likes", async () => {
  const owner = await createUser();
  const commenter = await createUser();
  const post = await Post.create({
    user: owner._id,
    content: "Post with engagement",
    commentsCount: 1,
  });
  const comment = await Comment.create({
    post: post._id,
    user: commenter._id,
    content: "Comment to clean up",
  });

  await Like.create({
    user: commenter._id,
    targetType: "post",
    targetId: post._id,
    targetModel: "Post",
  });
  await Like.create({
    user: owner._id,
    targetType: "comment",
    targetId: comment._id,
    targetModel: "Comment",
  });

  const response = await request(app)
    .delete(`/api/posts/${post._id}`)
    .set("Origin", origin)
    .set("Cookie", authCookie(owner._id));

  assert.equal(response.status, 200);
  assert.equal(await Post.countDocuments({ _id: post._id }), 0);
  assert.equal(await Comment.countDocuments({ post: post._id }), 0);
  assert.equal(await Like.countDocuments({ targetId: post._id }), 0);
  assert.equal(await Like.countDocuments({ targetId: comment._id }), 0);
});

test("comment endpoint rejects blank content", async () => {
  const user = await createUser();
  const post = await Post.create({ user: user._id, content: "Post for comments" });

  const response = await request(app)
    .post(`/api/comments/${post._id}`)
    .set("Origin", origin)
    .set("Cookie", authCookie(user._id))
    .send({ content: "   " });

  assert.equal(response.status, 422);
  assert.equal(response.body.message, "Request validation failed");
});

test("comment creation, fetch, and deletion maintain commentsCount", async () => {
  const owner = await createUser();
  const commenter = await createUser();
  const post = await Post.create({
    user: owner._id,
    content: "Public commentable post",
  });

  const createResponse = await request(app)
    .post(`/api/comments/${post._id}`)
    .set("Origin", origin)
    .set("Cookie", authCookie(commenter._id))
    .send({ content: "A useful comment" });

  assert.equal(createResponse.status, 201);

  const commentId = createResponse.body.data._id;
  const getResponse = await request(app)
    .get(`/api/comments/${post._id}`)
    .set("Cookie", authCookie(owner._id));

  assert.equal(getResponse.status, 200);
  assert.equal(getResponse.body.data.comments.length, 1);

  const deleteResponse = await request(app)
    .delete(`/api/comments/${commentId}`)
    .set("Origin", origin)
    .set("Cookie", authCookie(commenter._id));

  assert.equal(deleteResponse.status, 200);
  assert.equal((await Post.findById(post._id)).commentsCount, 0);
});

test("comments on connections-only posts are hidden from outsiders", async () => {
  const owner = await createUser();
  const outsider = await createUser();
  const post = await Post.create({
    user: owner._id,
    content: "Connections only",
    visibility: "connections",
  });

  const response = await request(app)
    .get(`/api/comments/${post._id}`)
    .set("Cookie", authCookie(outsider._id));

  assert.equal(response.status, 404);
  assert.equal(response.body.message, "Post not found");
});

test("liking the same post twice toggles it back to unliked", async () => {
  const owner = await createUser();
  const liker = await createUser();
  const post = await Post.create({ user: owner._id, content: "Like this post" });

  const firstResponse = await request(app)
    .post(`/api/likes/post/${post._id}`)
    .set("Origin", origin)
    .set("Cookie", authCookie(liker._id));

  assert.equal(firstResponse.status, 200);
  assert.equal(firstResponse.body.data.liked, true);
  assert.equal(firstResponse.body.data.likesCount, 1);

  const secondResponse = await request(app)
    .post(`/api/likes/post/${post._id}`)
    .set("Origin", origin)
    .set("Cookie", authCookie(liker._id));

  assert.equal(secondResponse.status, 200);
  assert.equal(secondResponse.body.data.liked, false);
  assert.equal(secondResponse.body.data.likesCount, 0);
});

test("concurrent like toggles keep records and counters consistent", async () => {
  const owner = await createUser();
  const liker = await createUser();
  const post = await Post.create({ user: owner._id, content: "Concurrent like test" });

  await Like.init();

  const [firstResponse, secondResponse] = await Promise.all([
    request(app)
      .post(`/api/likes/post/${post._id}`)
      .set("Origin", origin)
      .set("Cookie", authCookie(liker._id)),
    request(app)
      .post(`/api/likes/post/${post._id}`)
      .set("Origin", origin)
      .set("Cookie", authCookie(liker._id)),
  ]);

  assert.equal(firstResponse.status, 200);
  assert.equal(secondResponse.status, 200);
  assert.equal((await Post.findById(post._id)).likesCount, 0);
  assert.equal(
    await Like.countDocuments({
      user: liker._id,
      targetType: "post",
      targetId: post._id,
    }),
    0
  );
});

test("connection request and acceptance create a mutual connection", async () => {
  const requester = await createUser();
  const recipient = await createUser();

  const sendResponse = await request(app)
    .post(`/api/connections/connect/${recipient._id}`)
    .set("Origin", origin)
    .set("Cookie", authCookie(requester._id));

  assert.equal(sendResponse.status, 200);

  const pendingRecipient = await User.findById(recipient._id);
  assert.equal(
    pendingRecipient.pendingRequests.some(
      (id) => String(id) === String(requester._id)
    ),
    true
  );

  const acceptResponse = await request(app)
    .post(`/api/connections/accept/${requester._id}`)
    .set("Origin", origin)
    .set("Cookie", authCookie(recipient._id));

  assert.equal(acceptResponse.status, 200);

  const updatedRequester = await User.findById(requester._id);
  const updatedRecipient = await User.findById(recipient._id);

  assert.equal(
    updatedRequester.connections.some(
      (id) => String(id) === String(recipient._id)
    ),
    true
  );
  assert.equal(
    updatedRecipient.connections.some(
      (id) => String(id) === String(requester._id)
    ),
    true
  );
});
