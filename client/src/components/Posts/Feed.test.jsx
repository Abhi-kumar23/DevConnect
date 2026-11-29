import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";

const postsService = vi.hoisted(() => ({
  getFeed: vi.fn(),
  createPost: vi.fn(),
  likePost: vi.fn(),
  commentPost: vi.fn(),
}));

vi.mock("../../services/posts", () => ({ postsService }));

import Feed from "./Feed";

const renderFeed = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <Feed />
    </QueryClientProvider>
  );
};

describe("Feed", () => {
  let consoleError;

  beforeEach(() => {
    postsService.getFeed.mockReset();
    consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleError.mockRestore();
  });

  it("shows an empty state when the feed has no posts", async () => {
    postsService.getFeed.mockResolvedValue({
      data: {
        data: {
          data: [],
          pagination: { page: 1, pages: 1 },
        },
      },
    });

    renderFeed();

    expect(await screen.findByText("No posts to show")).toBeInTheDocument();
  });

  it("shows an error state when the feed request fails", async () => {
    postsService.getFeed.mockRejectedValue(new Error("Network failure"));

    renderFeed();

    expect(await screen.findByText("Error loading feed")).toBeInTheDocument();
  });
});
