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

  const inboxQuery = useQuery({
    queryKey: ["workspace-inbox", workspaceId, platformFilter],
    queryFn: () => fetchWorkspaceInbox(workspaceId!, platformFilter),
    enabled: Boolean(workspaceId),
  });

  const liveItems = inboxQuery.data ?? [];
  const hasLiveItems = liveItems.length > 0;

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
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Unified Inbox</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Comments, mentions, and messages from connected channels.
          </p>
        </div>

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
      </div>

      {!hasLiveItems ? (
        <DemoBanner
          description="Reply actions are enabled for accounts whose granted OAuth scopes support replies. Toggle Demo Preview to inspect sample conversations."
          showDemo={showDemo}
          onToggleDemo={() => setShowDemo((prev) => !prev)}
        />
      ) : null}

      {hasLiveItems ? (
        <div className="space-y-3">
          {liveItems.map((msg) => (
            <Card key={msg.id}>
              <CardContent className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold">{msg.authorName}</span>
                    <Badge variant="secondary">{msg.provider}</Badge>
                    <Badge variant={msg.status === "resolved" ? "success" : "accent"}>
                      {msg.status}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button asChild variant="ghost" size="sm">
                      <Link
                        to="/composer"
                        state={{
                          initialTitle: `Follow-up to ${msg.authorName}`,
                          initialCaption: msg.body,
                        }}
                      >
                        <PenSquare />
                        <span>Create Post</span>
                      </Link>
                    </Button>
                    {msg.status !== "resolved" ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleResolve(msg.id)}
                      >
                        <CheckCircle2 />
                        <span>Resolve</span>
                      </Button>
                    ) : null}
                  </div>
                </div>

                <p className="mt-2 text-sm text-muted-foreground">{msg.body}</p>

                {msg.replySupported ? (
                  <div className="mt-3 flex gap-2">
                    <Input
                      type="text"
                      placeholder="Write a reply..."
                      value={replyDrafts[msg.id] ?? ""}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [msg.id]: e.target.value }))
                      }
                    />
                    <Button type="button" size="sm" onClick={() => void handleReply(msg.id)}>
                      <Send />
                      <span>Reply</span>
                    </Button>
                  </div>
                ) : (
                  <div className="mt-3 flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300">
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Reply capability unavailable for this account&apos;s granted permissions.
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : showDemo ? (
        <div className="space-y-3">
          {DEMO_INBOX_ITEMS.map((msg) => (
            <Card key={msg.id}>
              <CardContent className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold">{msg.author}</span>
                    <Badge variant="secondary">{msg.platform}</Badge>
                    <Badge variant="accent">Demo</Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">{msg.time}</span>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{msg.preview}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Inbox className="h-5 w-5" />}
          title="No inbox conversations yet"
          description="Connected accounts with comment or messaging permissions will sync conversations here."
        />
      )}
    </div>
  );
}
