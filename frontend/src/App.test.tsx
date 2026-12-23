import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import App from "./App";

const campaigns = [
  { id: 1, name: "Spring Sale", brand: "Acme", placement: "search", status: "active", daily_budget: 120, created_at: "" },
];

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const ok = (body: unknown, status = 200) => ({ ok: true, status, statusText: "OK", json: async () => body });
      if (url.includes("/analytics/categories?")) {
        return ok([{ category: "Books", reviews: 100, avg_rating: 4.5, verified_share: 0.8 }]);
      }
      if (url.endsWith("/campaigns") && init?.method === "POST") return ok({ ...campaigns[0], id: 2 }, 201);
      if (url.includes("/campaigns")) return ok({ items: campaigns, total: 1 });
      return { ok: false, status: 404, statusText: "Not Found", json: async () => ({}) };
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

function renderApp() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <App />
    </QueryClientProvider>,
  );
}

test("shows campaigns and category analytics", async () => {
  renderApp();
  expect(await screen.findByText("Spring Sale")).toBeInTheDocument();
  expect(await screen.findByText(/100 reviews/)).toBeInTheDocument();
});

test("submits a new campaign only when the form is valid", async () => {
  renderApp();
  await screen.findByText("Spring Sale");
  const add = screen.getByRole("button", { name: "Add campaign" });
  expect(add).toBeDisabled();
  await userEvent.type(screen.getByLabelText("Campaign name"), "Summer");
  await userEvent.type(screen.getByLabelText("Campaign brand"), "Acme");
  expect(add).toBeEnabled();
  await userEvent.click(add);
  await waitFor(() =>
    expect(vi.mocked(fetch)).toHaveBeenCalledWith(
      expect.stringMatching(/\/campaigns$/),
      expect.objectContaining({ method: "POST" }),
    ),
  );
});

test("surfaces API errors", async () => {
  vi.mocked(fetch).mockImplementation(async () => ({ ok: false, status: 500, statusText: "Server Error", json: async () => ({}) }) as Response);
  renderApp();
  expect((await screen.findAllByRole("alert")).length).toBeGreaterThan(0);
});
