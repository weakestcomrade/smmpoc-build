import { useEffect, useState } from "react";
import { Plus, Mic, Phone, Users, FileText, Clock, User } from "lucide-react";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";
import { Badge } from "../ui/badge";
import { useSessions, initializeSessions } from "../../stores/sessionStore";
import type { SessionItem, SessionStatus } from "../../types/electron";

const TYPE_CONFIG: Record<string, { label: string; icon: typeof Mic }> = {
  dictation: { label: "Dictation", icon: Mic },
  client_call: { label: "Client Call", icon: Phone },
  meeting: { label: "Meeting", icon: Users },
  deposition: { label: "Deposition", icon: FileText },
};

const STATUS_CONFIG: Record<SessionStatus, { label: string; variant: "default" | "secondary" | "outline" }> = {
  processing: { label: "Processing", variant: "secondary" },
  draft: { label: "Draft", variant: "outline" },
  approved: { label: "Approved", variant: "default" },
};

function formatDuration(ms: number | null): string {
  if (!ms) return "";
  const seconds = Math.floor(ms / 1000);
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) {
    return `Today, ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  }
  return d.toLocaleDateString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function getSummaryPreview(session: SessionItem): string {
  if (!session.summary) return session.transcript?.slice(0, 120) || "No transcript yet";
  try {
    const parsed = JSON.parse(session.summary);
    return parsed.overview || parsed.title || "";
  } catch {
    return "";
  }
}

interface SessionListViewProps {
  onSelectSession: (id: number) => void;
  onNewSession: () => void;
}

export default function SessionListView({ onSelectSession, onNewSession }: SessionListViewProps) {
  const sessions = useSessions();
  const [filter, setFilter] = useState<SessionStatus | "all">("all");

  useEffect(() => {
    initializeSessions();
  }, []);

  const filtered = filter === "all" ? sessions : sessions.filter((s) => s.status === filter);

  const filters: Array<{ value: SessionStatus | "all"; label: string }> = [
    { value: "all", label: "All" },
    { value: "draft", label: "Drafts" },
    { value: "approved", label: "Approved" },
  ];

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <h1 className="text-lg font-semibold text-foreground">Sessions</h1>
        <Button size="sm" onClick={onNewSession}>
          <Plus className="w-4 h-4 mr-1.5" />
          New Session
        </Button>
      </div>

      <div className="flex gap-1 px-5 pt-3 pb-1">
        {filters.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`px-3 py-1 text-xs rounded-full transition-colors ${
              filter === f.value
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-3 space-y-2">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Mic className="w-10 h-10 mb-3 opacity-30" />
            <p className="text-sm">No sessions yet</p>
            <p className="text-xs mt-1">Create a new session to start recording</p>
          </div>
        ) : (
          filtered.map((session) => {
            const typeConfig = TYPE_CONFIG[session.session_type] || TYPE_CONFIG.dictation;
            const statusConfig = STATUS_CONFIG[session.status];
            const TypeIcon = typeConfig.icon;

            return (
              <Card
                key={session.id}
                className="cursor-pointer hover:border-border-hover transition-colors"
                onClick={() => onSelectSession(session.id)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <TypeIcon className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                        <h3 className="text-sm font-medium text-foreground truncate">
                          {session.name}
                        </h3>
                      </div>

                      <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                        {getSummaryPreview(session)}
                      </p>

                      <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                        <span>{formatDate(session.created_at)}</span>
                        {session.audio_duration_ms && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDuration(session.audio_duration_ms)}
                          </span>
                        )}
                        {session.client_name && (
                          <span className="flex items-center gap-1">
                            <User className="w-3 h-3" />
                            {session.client_name}
                          </span>
                        )}
                      </div>
                    </div>

                    <Badge variant={statusConfig.variant} className="text-[10px] shrink-0">
                      {statusConfig.label}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
