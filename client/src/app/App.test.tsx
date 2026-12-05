import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

const mockHealthResponse = {
  status: "ok",
  service: "socialmax-api",
  version: "0.1.0",
  environment: "test",
  timestamp: new Date().toISOString(),
  uptimeSeconds: 5,
  demoModeEnabled: true,
  dependencies: {
    mongodb: { status: "connected", readyState: 1 },
    queue: {
      mode: "dev_fallback",
      status: "fallback",
      durable: false,
      message: "Using dev fallback",
    },
  },
};

const mockAuthSession = {
  user: {
    id: "user_1",
    name: "Alice Founder",
    email: "alice@socialmax.test",
    avatar: null,
    emailVerifiedAt: null,
    createdAt: new Date().toISOString(),
  },
  workspaces: [
    {
      id: "ws_1",
      name: "Acme Studio",
      slug: "acme-studio-123",
      ownerId: "user_1",
      timezone: "UTC",
      brandVoice: "Crisp and helpful",
      brandGuidelines: "",
      role: "owner",
      createdAt: new Date().toISOString(),
    },
  ],
  csrfToken: "csrf_test_token_123",
};

describe("SocialMax Phase 2 Auth & AppShell", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows marketing page on / and login/register UI on /login when unauthenticated", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/api/v1/auth/me")) {
          return {
            ok: false,
            status: 401,
            json: async () => ({ error: { code: "UNAUTHORIZED", message: "Auth required" } }),
          };
        }
        return { ok: true, status: 200, json: async () => mockHealthResponse };
      }),
    );

    render(<App />);

    await waitFor(
      () => {
        expect(
          screen.getByRole("heading", { level: 1, name: /Create at the speed of AI/i }),
        ).toBeInTheDocument();
      },
      { timeout: 5000 },
    );

    const registerLinks = screen.getAllByRole("link", { name: /^Register$/i });
    fireEvent.click(registerLinks[0]!);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Create your SocialMax account/i }),
      ).toBeInTheDocument();
    });

    const signInTab = screen.getByRole("tab", { name: "Sign In" });
    fireEvent.mouseDown(signInTab);
    fireEvent.click(signInTab);
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /Sign in to SocialMax/i })).toBeInTheDocument();
    });
  }, 15000);

  it("renders workspace switcher, health status, and navigates routes when authenticated", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/api/v1/auth/me")) {
          return { ok: true, status: 200, json: async () => mockAuthSession };
        }
        if (url.includes("/api/v1/health")) {
          return { ok: true, status: 200, json: async () => mockHealthResponse };
        }
        return { ok: true, status: 200, json: async () => ({ members: [], logs: [] }) };
      }),
    );

    render(<App />);

    await waitFor(() => {
      const header = screen.getByRole("banner");
      expect(within(header).getByText("Acme Studio")).toBeInTheDocument();
      expect(screen.getByText("OK")).toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Primary navigation" });
    fireEvent.click(within(nav).getByRole("link", { name: /AI Studio/i }));
    expect(screen.getByRole("heading", { name: "AI Studio" })).toBeInTheDocument();

    fireEvent.click(within(nav).getByRole("link", { name: /Social Accounts/i }));
    expect(screen.getByRole("heading", { name: "Social Accounts" })).toBeInTheDocument();

    fireEvent.click(within(nav).getByRole("link", { name: /Create Post/i }));
    expect(screen.getByRole("heading", { name: "Create Post" })).toBeInTheDocument();
  });
});
