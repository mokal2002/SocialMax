import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Inbox, PenSquare, Send } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { DemoBanner } from "../../components/ui/DemoBanner";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/input";
import { PageTransition } from "../../components/ui/MotionPrimitives";
import { PageHeader } from "../../components/ui/PageHeader";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import {
  ApiClientError,
  fetchWorkspaceInbox,
  replyInboxItemApi,
  resolveInboxItemApi,
} from "../../lib/api";
import { useAuth } from "../auth/useAuth";
import { DEMO_INBOX_ITEMS } from "../demo/demoData";

export function InboxPage() {
  const queryClient = useQueryClient();
  const { activeWorkspace } = useAuth();
  const workspaceId = activeWorkspace?.id;
  const [showDemo, setShowDemo] = useState(false);
  const [platformFilter, setPlatformFilter] = useState("all");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [selectedLiveId, setSelectedLiveId] = useState<string | null>(null);
  const [selectedDemoId, setSelectedDemoId] = useState<string>(DEMO_INBOX_ITEMS[0]?.id ?? "");

  const inboxQuery = useQuery({
    queryKey: ["workspace-inbox", workspaceId, platformFilter],
    queryFn: () => fetchWorkspaceInbox(workspaceId!, platformFilter),
    enabled: Boolean(workspaceId),
  });

  const liveItems = inboxQuery.data ?? [];
  const hasLiveItems = liveItems.length > 0;
  const activeLiveItem =
    liveItems.find((item) => item.id === selectedLiveId) ?? liveItems[0] ?? null;
  const activeDemoItem =
    DEMO_INBOX_ITEMS.find((item) => item.id === selectedDemoId) ?? DEMO_INBOX_ITEMS[0] ?? null;

  const handleResolve = async (itemId: string) => {
    if (!workspaceId) return;
    try {
      await resolveInboxItemApi(workspaceId, itemId);
      toast.success("Conversation marked resolved.");
      await queryClient.invalidateQueries({ queryKey: ["workspace-inbox", workspaceId] });
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to resolve item.");
    }
  };

  const handleReply = async (itemId: string) => {
    if (!workspaceId) return;
    const text = replyDrafts[itemId]?.trim();
    if (!text) return;
    try {
      await replyInboxItemApi(workspaceId, itemId, text);
      setReplyDrafts((prev) => ({ ...prev, [itemId]: "" }));
      toast.success("Reply saved.");
      await queryClient.invalidateQueries({ queryKey: ["workspace-inbox", workspaceId] });
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to send reply.");
    }
  };

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        eyebrow="Engage & Automate"
        title="Unified Inbox"
        description="Comments, mentions, and messages from connected channels."
        actions={
          <Select value={platformFilter} onValueChange={setPlatformFilter}>
            <SelectTrigger aria-label="Filter inbox by platform" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All platforms</SelectItem>
              <SelectItem value="instagram">Instagram</SelectItem>
              <SelectItem value="facebook_page">Facebook Pages</SelectItem>
              <SelectItem value="linkedin">LinkedIn</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      {!hasLiveItems ? (
        <DemoBanner
          description="Reply actions are enabled for accounts whose granted OAuth scopes support replies. Toggle Demo Preview to inspect sample conversations."
          showDemo={showDemo}
          onToggleDemo={() => setShowDemo((prev) => !prev)}
        />
      ) : null}

      {hasLiveItems ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-2.5 lg:col-span-5">
            {liveItems.map((msg) => {
              const selected = activeLiveItem?.id === msg.id;
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => setSelectedLiveId(msg.id)}
                  className={`w-full rounded-xl border p-4 text-left transition-colors ${
                    selected
                      ? "border-primary bg-accent/50"
                      : "bg-card hover:border-primary/40 hover:bg-accent/30"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold">{msg.authorName}</span>
                    <Badge variant={msg.status === "resolved" ? "success" : "accent"}>
                      {msg.status}
                    </Badge>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{msg.provider}</span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{msg.body}</p>
                </button>
              );
            })}
          </div>

          <div className="min-w-0 lg:col-span-7">
            {activeLiveItem ? (
              <Card>
                <CardContent className="space-y-4 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-semibold">{activeLiveItem.authorName}</span>
                      <Badge variant="secondary">{activeLiveItem.provider}</Badge>
                      <Badge variant={activeLiveItem.status === "resolved" ? "success" : "accent"}>
                        {activeLiveItem.status}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button asChild variant="ghost" size="sm">
                        <Link
                          to="/composer"
                          state={{
                            initialTitle: `Follow-up to ${activeLiveItem.authorName}`,
                            initialCaption: activeLiveItem.body,
                          }}
                        >
                          <PenSquare />
                          <span>Create Post</span>
                        </Link>
                      </Button>
                      {activeLiveItem.status !== "resolved" ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void handleResolve(activeLiveItem.id)}
                        >
                          <CheckCircle2 />
                          <span>Resolve</span>
                        </Button>
                      ) : null}
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-foreground">{activeLiveItem.body}</p>

                  {activeLiveItem.replySupported ? (
                    <div className="flex flex-wrap gap-2 pt-2 sm:flex-nowrap">
                      <Input
                        type="text"
                        placeholder="Write a reply..."
                        value={replyDrafts[activeLiveItem.id] ?? ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [activeLiveItem.id]: e.target.value,
                          }))
                        }
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => void handleReply(activeLiveItem.id)}
                      >
                        <Send />
                        <span>Reply</span>
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        Reply capability unavailable for this account&apos;s granted permissions.
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      ) : showDemo ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-2.5 lg:col-span-5">
            {DEMO_INBOX_ITEMS.map((msg) => {
              const selected = activeDemoItem?.id === msg.id;
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => setSelectedDemoId(msg.id)}
                  className={`w-full rounded-xl border p-4 text-left transition-colors ${
                    selected
                      ? "border-primary bg-accent/50"
                      : "bg-card hover:border-primary/40 hover:bg-accent/30"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold">{msg.author}</span>
                    <span className="text-xs text-muted-foreground">{msg.time}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge variant="secondary">{msg.platform}</Badge>
                    <Badge variant="accent">Demo</Badge>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{msg.preview}</p>
                </button>
              );
            })}
          </div>

          <div className="min-w-0 lg:col-span-7">
            {activeDemoItem ? (
              <Card>
                <CardContent className="space-y-4 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-semibold">{activeDemoItem.author}</span>
                      <Badge variant="secondary">{activeDemoItem.platform}</Badge>
                      <Badge variant="accent">Demo</Badge>
                    </div>
                    <span className="text-xs text-muted-foreground">{activeDemoItem.time}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-foreground">
                    {activeDemoItem.preview}
                  </p>
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      ) : (
        <EmptyState
          icon={<Inbox className="h-5 w-5" />}
          title="No inbox conversations yet"
          description="Connected accounts with comment or messaging permissions will sync conversations here."
        />
      )}
    </PageTransition>
  );
}
