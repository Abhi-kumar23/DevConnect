import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import PostCard from "./PostCard";

const post = {
  _id: "post-1",
  content: "Testing a post",
  createdAt: "2026-01-01T10:00:00.000Z",
  likesCount: 3,
  commentsCount: 1,
  isLiked: true,
  user: {
    _id: "user-1",
    firstName: "Abhishek",
    lastName: "Kumar",
    headline: "Developer",
  },
};

describe("PostCard", () => {
  it("renders counters and submits a comment", async () => {
    const user = userEvent.setup();
    const onLike = vi.fn();
    const onComment = vi.fn();

    render(
      <MemoryRouter>
        <PostCard post={post} onLike={onLike} onComment={onComment} />
      </MemoryRouter>
    );

    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();

    const [likeButton, commentsButton] = screen.getAllByRole("button");
    await user.click(likeButton);
    expect(onLike).toHaveBeenCalledOnce();

    await user.click(commentsButton);
    await user.type(
      screen.getByPlaceholderText("Write a comment..."),
      "Useful post"
    );
    await user.click(screen.getByRole("button", { name: "Post" }));

    expect(onComment).toHaveBeenCalledWith("Useful post");
  });
});
