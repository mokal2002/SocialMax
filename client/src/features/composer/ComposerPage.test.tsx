import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "../../components/ui/tooltip";
import { AuthContext } from "../auth/useAuth";
import { ComposerPage } from "./ComposerPage";

function renderComposer(initialState?: Record<string, unknown>) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthContext.Provider
          value={{
            user: {
              id: "user_1",
              name: "Alice",
              email: "alice@test.com",
              avatar: null,
              emailVerifiedAt: null,
              createdAt: new Date().toISOString(),
            },
            workspaces: [
              {
                id: "ws_1",
                name: "Acme Studio",
                slug: "acme-studio",
                ownerId: "user_1",
                timezone: "UTC",
                brandVoice: "Crisp & practical",
                brandGuidelines: "Avoid hype",
                role: "owner",
                createdAt: new Date().toISOString(),
              },
            ],
            activeWorkspace: {
              id: "ws_1",
              name: "Acme Studio",
              slug: "acme-studio",
              ownerId: "user_1",
              timezone: "UTC",
              brandVoice: "Crisp & practical",
              brandGuidelines: "Avoid hype",
              role: "owner",
              createdAt: new Date().toISOString(),
            },
            isLoading: false,
            setActiveWorkspaceId: vi.fn(),
            applySession: vi.fn(),
            refreshSession: vi.fn(async () => undefined),
            logout: vi.fn(async () => undefined),
          }}
        >
          <MemoryRouter initialEntries={[{ pathname: "/composer", state: initialState }]}>
            <Routes>
              <Route path="/composer" element={<ComposerPage />} />
            </Routes>
          </MemoryRouter>
        </AuthContext.Provider>
      </TooltipProvider>
    </QueryClientProvider>,
  );
}

describe("Connected Composer Experience", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("generates AI caption & hashtags inside Composer, preserves draft, and saves post", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";

      if (url.includes("/ai/status")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            status: {
              geminiConfigured: true,
              openaiConfigured: false,
              videoProviderConfigured: false,
              defaultProvider: "gemini",
            },
          }),
        };
      }
      if (url.includes("/ai/generate-text") && method === "POST") {
        return {
          ok: true,
          status: 201,
          json: async () => ({
            job: {
              id: "job_1",
              workspaceId: "ws_1",
              userId: "user_1",
              provider: "gemini",
              modelName: "gemini-3-flash-preview",
              taskType: "caption_hashtags",
              inputSummary: "Launch post",
              status: "completed",
              result: {
                caption: "AI-generated launch caption",
                hashtags: ["#SocialMax", "#Launch"],
                suggestedCta: "Try it today",
                variations: ["AI-generated launch caption", "Option 2 caption"],
                warnings: [],
                platformVariants: [
                  {
                    platform: "linkedin",
                    caption: "LinkedIn tailored post",
                    hashtags: ["#B2B"],
                  },
                  {
                    platform: "instagram",
                    caption: "Instagram engaging post",
                    hashtags: ["#Creator"],
                  },
                ],
              },
              mediaAssetId: null,
              providerJobId: null,
              costEstimate: null,
              usage: null,
              error: null,
              isAiGenerated: true,
              createdAt: new Date().toISOString(),
            },
          }),
        };
      }
      if (url.endsWith("/posts") && method === "POST") {
        const body = JSON.parse(String(init?.body)) as { title: string; variants: unknown[] };
        return {
          ok: true,
          status: 201,
          json: async () => ({
            post: {
              id: "post_1",
              workspaceId: "ws_1",
              createdBy: "user_1",
              title: body.title,
              internalNotes: "",
              status: "draft",
              scheduledAt: null,
              timezone: "UTC",
              approvalRequired: true,
              approvedBy: null,
              approvedAt: null,
              variants: [],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          }),
        };
      }
      if (url.includes("/social-accounts")) {
        return { ok: true, status: 200, json: async () => ({ accounts: [], providers: [] }) };
      }
      if (url.includes("/media")) {
        return { ok: true, status: 200, json: async () => ({ assets: [] }) };
      }
      if (url.includes("/publishing/jobs")) {
        return { ok: true, status: 200, json: async () => ({ jobs: [] }) };
      }
      if (url.includes("/ai/history")) {
        return { ok: true, status: 200, json: async () => ({ jobs: [] }) };
      }
      return { ok: true, status: 200, json: async () => ({ posts: [] }) };
    });

    vi.stubGlobal("fetch", fetchMock);
    renderComposer();

    // User types existing draft
    const captionInput = screen.getByLabelText("Main Caption");
    fireEvent.change(captionInput, { target: { value: "My existing draft." } });

    // Open AI Assistant Sheet
    const aiButtons = screen.getAllByRole("button", { name: /AI Assistant/i });
    fireEvent.click(aiButtons[0]!);

    await waitFor(() => {
      expect(screen.getByText("AI Writing Assistant")).toBeInTheDocument();
    });

    // Generate inside Sheet
    const runBtn = await screen.findByRole("button", { name: /Run: Caption \+ hashtags/i });
    await waitFor(() => expect(runBtn).not.toBeDisabled());
    fireEvent.click(runBtn);

    await waitFor(() => {
      expect(screen.getByLabelText("AI generated caption preview")).toHaveValue(
        "AI-generated launch caption",
      );
    });

    // Existing draft is still preserved before applying
    expect(screen.getByLabelText("Main Caption")).toHaveValue("My existing draft.");

    // Append to existing caption & add hashtags
    fireEvent.click(screen.getByRole("button", { name: "Append" }));
    expect(screen.getByLabelText("Main Caption")).toHaveValue(
      "My existing draft.\n\nAI-generated launch caption",
    );

    fireEvent.click(screen.getByRole("button", { name: "Add Hashtags" }));
    expect(screen.getAllByText("#SocialMax").length).toBeGreaterThan(0);

    // Apply platform variants and close the AI Assistant sheet
    fireEvent.click(screen.getByRole("button", { name: "Apply Platform Variants" }));
    fireEvent.click(screen.getByRole("button", { name: "Close navigation menu" }));

    await waitFor(() => {
      expect(screen.getByLabelText("LinkedIn variant caption")).toHaveValue(
        "LinkedIn tailored post",
      );
    });

    // Save draft
    fireEvent.click(screen.getByRole("button", { name: /Save Draft/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Update Draft/i })).toBeInTheDocument();
    });
  });

  it("populates Composer from AI Studio handoff state", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          posts: [],
          assets: [],
          jobs: [],
          accounts: [],
          providers: [],
          status: {
            geminiConfigured: false,
            openaiConfigured: false,
            videoProviderConfigured: false,
            defaultProvider: null,
          },
        }),
      })),
    );

    renderComposer({
      initialCaption: "Handoff caption from AI Studio",
      initialHashtags: ["#Handoff"],
      initialCta: "Sign up now",
      initialPlatforms: ["linkedin"],
    });

    expect(screen.getByLabelText("Main Caption")).toHaveValue("Handoff caption from AI Studio");
    expect(screen.getByLabelText("Call to Action (optional)")).toHaveValue("Sign up now");
    expect(screen.getAllByText("#Handoff").length).toBeGreaterThan(0);
  });
});
