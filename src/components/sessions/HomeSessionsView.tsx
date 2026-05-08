import { useEffect, useState } from "react";
import { Mic, Phone, Users, FileText, Clock, User } from "lucide-react";
import { Card, CardContent } from "../ui/card";
import { Badge } from "../ui/badge";
import { useSessions, initializeSessions } from "../../stores/sessionStore";
import SessionDetailView from "./SessionDetailView";
import type { SessionItem, SessionStatus } from "../../types/electron";

const TYPE_CONFIG: Record<string, { label: string; icon: typeof Mic }> = {
  dictation: { label: "Dictation", icon: Mic },
  client_call: { label: "Client Call", icon: Phone },
  meeting: { label: "Meeting", icon: Users },
  deposition: { label: "Deposition", icon: FileText },
};

const STATUS_STYLE: Record<SessionStatus, { label: string; variant: "default" | "secondary" | "outline" }> = {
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
  if (isToday) return `Today, ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return `Yesterday, ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  return d.toLocaleDateString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function getSummaryPreview(session: SessionItem): string {
  if (!session.summary) return session.transcript?.slice(0, 100) || "";
  try {
    const parsed = JSON.parse(session.summary);
    return parsed.overview || parsed.title || "";
  } catch {
    return "";
  }
}

function getSummaryTitle(session: SessionItem): string | null {
  if (!session.summary) return null;
  try {
    return JSON.parse(session.summary).title || null;
  } catch {
    return null;
  }
}

const FILTERS: Array<{ value: SessionStatus | "all"; label: string }> = [
  { value: "all", label: "All" },
  { value: "draft", label: "Drafts" },
  { value: "approved", label: "Approved" },
];

export default function HomeSessionsView() {
  const sessions = useSessions();
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [filter, setFilter] = useState<SessionStatus | "all">("all");

  useEffect(() => {
    initializeSessions();
  }, []);

  if (selectedSessionId !== null) {
    return (
      <SessionDetailView
        sessionId={selectedSessionId}
        onBack={() => setSelectedSessionId(null)}
      />
    );
  }

  const filtered = filter === "all" ? sessions : sessions.filter((s) => s.status === filter);
  const recent = filtered.slice(0, 20);

  return (
    <div className="flex flex-col h-full">
      <div className="px-5 py-4 border-b border-border">
        <h1 className="text-lg font-semibold text-foreground">Home</h1>
        <div className="flex gap-1 mt-2">
          {FILTERS.map((f) => (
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
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4">
        {recent.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Mic className="w-12 h-12 mb-4 opacity-20" />
            <p className="text-sm font-medium">No sessions yet</p>
            <p className="text-xs mt-1">Go to the Listen tab to create your first session</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {recent.map((session) => {
              const typeConfig = TYPE_CONFIG[session.session_type] || TYPE_CONFIG.dictation;
              const statusConfig = STATUS_STYLE[session.status];
              const TypeIcon = typeConfig.icon;
              const summaryTitle = getSummaryTitle(session);
              const preview = getSummaryPreview(session);

              return (
                <Card
                  key={session.id}
                  className="cursor-pointer hover:border-border-hover transition-colors"
                  onClick={() => setSelectedSessionId(session.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div className="shrink-0 w-7 h-7 rounded-md bg-primary/8 flex items-center justify-center">
                          <TypeIcon className="w-3.5 h-3.5 text-primary/70" />
                        </div>
                        <h3 className="text-sm font-medium text-foreground truncate">
                          {summaryTitle || session.name}
                        </h3>
                      </div>
                      <Badge variant={statusConfig.variant} className="text-[10px] shrink-0">
                        {statusConfig.label}
                      </Badge>
                    </div>

                    {preview && (
                      <p className="text-xs text-muted-foreground line-clamp-2 mb-2 leading-relaxed">
                        {preview}
                      </p>
                    )}

                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground flex-wrap">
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
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
