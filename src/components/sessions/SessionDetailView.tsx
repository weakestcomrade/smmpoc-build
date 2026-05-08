import { useEffect, useState, useCallback } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Trash2,
  Clock,
  User,
  Mic,
  Phone,
  Users,
  FileText,
  ChevronDown,
  ChevronRight,
  Loader2,
  Scale,
  CalendarClock,
  ListChecks,
  AlertTriangle,
} from "lucide-react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Card, CardContent } from "../ui/card";
import { updateSessionInStore, removeSession } from "../../stores/sessionStore";
import type {
  SessionItem,
  SessionSummary,
  ExtractedItems,
} from "../../types/electron";

const TYPE_LABELS: Record<string, { label: string; icon: typeof Mic }> = {
  dictation: { label: "Dictation", icon: Mic },
  client_call: { label: "Client Call", icon: Phone },
  meeting: { label: "Meeting", icon: Users },
  deposition: { label: "Deposition", icon: FileText },
};

const PRIORITY_STYLE: Record<string, string> = {
  high: "bg-red-100 text-red-700",
  medium: "bg-amber-100 text-amber-700",
  low: "bg-green-100 text-green-700",
};

const PHRASE_TYPE_STYLE: Record<string, string> = {
  commitment: "bg-purple-100 text-purple-700",
  agreement: "bg-blue-100 text-blue-700",
  admission: "bg-orange-100 text-orange-700",
  waiver: "bg-amber-100 text-amber-700",
  threat: "bg-red-100 text-red-700",
  disclaimer: "bg-gray-100 text-gray-700",
  rights_assertion: "bg-teal-100 text-teal-700",
  confidentiality: "bg-indigo-100 text-indigo-700",
  liability: "bg-rose-100 text-rose-700",
};

const CONFIDENCE_STYLE: Record<string, string> = {
  high: "bg-green-100 text-green-700",
  medium: "bg-amber-100 text-amber-700",
  low: "bg-red-100 text-red-700",
};

interface CollapsibleSectionProps {
  title: string;
  icon: React.ReactNode;
  count: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

function CollapsibleSection({ title, icon, count, defaultOpen = false, children }: CollapsibleSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        className="w-full flex items-center gap-3 p-4 text-left hover:bg-muted/30 transition-colors"
        onClick={() => setOpen(!open)}
      >
        {icon}
        <span className="text-sm font-medium text-foreground flex-1">{title}</span>
        <Badge variant="secondary" className="text-[10px]">{count}</Badge>
        {open ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
      </button>
      {open && <div className="px-4 pb-4 pt-0">{children}</div>}
    </div>
  );
}

interface SessionDetailViewProps {
  sessionId: number;
  onBack: () => void;
}

export default function SessionDetailView({ sessionId, onBack }: SessionDetailViewProps) {
  const [session, setSession] = useState<SessionItem | null>(null);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [extracted, setExtracted] = useState<ExtractedItems | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);
  const [showRawTranscript, setShowRawTranscript] = useState(false);

  const loadSession = useCallback(async () => {
    const s = await window.electronAPI.getSession(sessionId);
    if (s) {
      setSession(s);
      if (s.summary) {
        try { setSummary(JSON.parse(s.summary)); } catch {}
      }
      if (s.extracted_items) {
        try { setExtracted(JSON.parse(s.extracted_items)); } catch {}
      }
    }
  }, [sessionId]);

  useEffect(() => { loadSession(); }, [loadSession]);

  const handleApprove = async () => {
    if (!session) return;
    const now = new Date().toISOString();
    await window.electronAPI.updateSession(sessionId, { status: "approved", approved_at: now } as any);
    setSession({ ...session, status: "approved", approved_at: now });
    updateSessionInStore(sessionId, { status: "approved", approved_at: now });
  };

  const handleDelete = async () => {
    if (!session) return;
    await window.electronAPI.deleteSession(sessionId);
    removeSession(sessionId);
    onBack();
  };

  if (!session) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const typeConfig = TYPE_LABELS[session.session_type] || TYPE_LABELS.dictation;
  const TypeIcon = typeConfig.icon;
  const isProcessing = session.status === "processing";

  const hasLegalPhrases = (extracted?.legalPhrases?.length ?? 0) > 0;
  const hasDeadlines = (extracted?.deadlines?.length ?? 0) > 0;
  const hasActionItems = (extracted?.actionItems?.length ?? 0) > 0;
  const hasExtracted = hasLegalPhrases || hasDeadlines || hasActionItems;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-3 border-b border-border">
        <button onClick={onBack} className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-sm font-semibold text-foreground truncate">
            {summary?.title || session.name}
          </h1>
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
            <TypeIcon className="w-3 h-3" />
            <span>{typeConfig.label}</span>
            {session.client_name && (
              <>
                <span className="text-border">|</span>
                <User className="w-3 h-3" />
                <span>{session.client_name}</span>
              </>
            )}
            {session.audio_duration_ms && (
              <>
                <span className="text-border">|</span>
                <Clock className="w-3 h-3" />
                <span>{Math.floor(session.audio_duration_ms / 1000)}s</span>
              </>
            )}
            <span className="text-border">|</span>
            <span>{new Date(session.created_at).toLocaleDateString()}</span>
          </div>
        </div>
        <Badge
          variant={session.status === "approved" ? "default" : session.status === "draft" ? "outline" : "secondary"}
          className="text-[10px]"
        >
          {session.status === "approved" ? "Approved" : session.status === "draft" ? "Draft" : "Processing"}
        </Badge>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {isProcessing ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mb-3" />
            <p className="text-sm font-medium">Processing transcript...</p>
          </div>
        ) : (
          <>
            {/* Summary */}
            {summary && (
              <Card>
                <CardContent className="p-5">
                  <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Summary</h2>
                  <h3 className="text-base font-medium text-foreground mb-2">{summary.title}</h3>
                  <p className="text-sm text-foreground/80 leading-relaxed mb-3">{summary.overview}</p>

                  {summary.body && (
                    <div className="border-t border-border/30 pt-3 mt-3 mb-3">
                      <p className="text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap">{summary.body}</p>
                    </div>
                  )}

                  {summary.keyPoints?.length > 0 && (
                    <div className="border-t border-border/30 pt-3 mt-3">
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Key Points</h4>
                      <ul className="space-y-1.5 pl-4">
                        {summary.keyPoints.map((kp, i) => (
                          <li key={i} className="text-sm text-foreground/80 list-disc">{kp}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {!summary && (
              <Card>
                <CardContent className="p-5">
                  <p className="text-sm text-muted-foreground italic">Summary unavailable — local model may not be loaded.</p>
                </CardContent>
              </Card>
            )}

            {/* Extracted Items */}
            {hasExtracted && (
              <div className="space-y-3">
                {/* Legal Phrases */}
                {hasLegalPhrases && (
                  <CollapsibleSection
                    title="Legal Phrases"
                    icon={<Scale className="w-4 h-4 text-purple-500" />}
                    count={extracted!.legalPhrases.length}
                    defaultOpen
                  >
                    <div className="space-y-2.5">
                      {extracted!.legalPhrases.map((lp, i) => (
                        <div key={i} className="rounded-md border border-border/60 p-3 space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge className={`text-[10px] ${PHRASE_TYPE_STYLE[lp.type] || "bg-muted text-muted-foreground"}`}>
                              {lp.type.replace("_", " ")}
                            </Badge>
                            {lp.confidence && (
                              <Badge className={`text-[10px] ${CONFIDENCE_STYLE[lp.confidence] || ""}`}>
                                {lp.confidence}
                              </Badge>
                            )}
                            {lp.partyType && (
                              <span className="text-[10px] text-muted-foreground capitalize">{lp.partyType}</span>
                            )}
                            {lp.speaker && (
                              <span className="text-[11px] text-muted-foreground ml-auto">{lp.speaker}</span>
                            )}
                          </div>
                          <p className="text-sm text-foreground font-medium">"{lp.phrase}"</p>
                          {lp.context && (
                            <p className="text-xs text-muted-foreground italic">{lp.context}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </CollapsibleSection>
                )}

                {/* Deadlines */}
                {hasDeadlines && (
                  <CollapsibleSection
                    title="Deadlines"
                    icon={<CalendarClock className="w-4 h-4 text-orange-500" />}
                    count={extracted!.deadlines.length}
                    defaultOpen
                  >
                    <div className="space-y-2.5">
                      {extracted!.deadlines.map((dl, i) => (
                        <div key={i} className="rounded-md border border-border/60 p-3 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-orange-600">{dl.date}</span>
                            {dl.assignee && (
                              <span className="text-[11px] text-muted-foreground">{dl.assignee}</span>
                            )}
                          </div>
                          <p className="text-sm text-foreground">{dl.description}</p>
                          {dl.rawText && (
                            <p className="text-xs text-muted-foreground italic">"{dl.rawText}"</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </CollapsibleSection>
                )}

                {/* Action Items */}
                {hasActionItems && (
                  <CollapsibleSection
                    title="Action Items"
                    icon={<ListChecks className="w-4 h-4 text-blue-500" />}
                    count={extracted!.actionItems.length}
                    defaultOpen
                  >
                    <div className="space-y-2.5">
                      {extracted!.actionItems.map((ai, i) => (
                        <div key={i} className="rounded-md border border-border/60 p-3 flex items-start gap-3">
                          <div className="flex-1 space-y-1">
                            <p className="text-sm text-foreground">{ai.task}</p>
                            {ai.assignee && (
                              <p className="text-xs text-muted-foreground">Assigned to: {ai.assignee}</p>
                            )}
                            {ai.context && (
                              <p className="text-xs text-muted-foreground italic">{ai.context}</p>
                            )}
                          </div>
                          <Badge className={`text-[10px] shrink-0 ${PRIORITY_STYLE[ai.priority] || "bg-muted text-muted-foreground"}`}>
                            {ai.priority}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </CollapsibleSection>
                )}

              </div>
            )}

            {/* Cleaned Transcript */}
            {session.transcript && (
              <Card>
                <CardContent className="p-0">
                  <button
                    className="w-full flex items-center justify-between p-4 text-sm font-medium text-foreground hover:bg-muted/30 transition-colors"
                    onClick={() => setShowTranscript(!showTranscript)}
                  >
                    <span>Transcript</span>
                    {showTranscript ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                  </button>
                  {showTranscript && (
                    <div className="px-4 pb-4 pt-0">
                      <p className="text-sm text-foreground/70 whitespace-pre-wrap leading-relaxed">
                        {session.transcript}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Original Transcript */}
            {session.raw_transcript && session.raw_transcript !== session.transcript && (
              <Card>
                <CardContent className="p-0">
                  <button
                    className="w-full flex items-center justify-between p-4 text-sm font-medium text-foreground hover:bg-muted/30 transition-colors"
                    onClick={() => setShowRawTranscript(!showRawTranscript)}
                  >
                    <span>Original Transcript</span>
                    {showRawTranscript ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                  </button>
                  {showRawTranscript && (
                    <div className="px-4 pb-4 pt-0">
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                        {session.raw_transcript}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>

      {/* Actions */}
      {!isProcessing && (
        <div className="flex items-center justify-between px-5 py-3 border-t border-border">
          <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={handleDelete}>
            <Trash2 className="w-3.5 h-3.5 mr-1.5" />
            Delete
          </Button>
          {session.status === "draft" && (
            <Button size="sm" onClick={handleApprove}>
              <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
              Approve
            </Button>
          )}
          {session.status === "approved" && session.approved_at && (
            <span className="text-xs text-muted-foreground">
              Approved {new Date(session.approved_at).toLocaleDateString()}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
