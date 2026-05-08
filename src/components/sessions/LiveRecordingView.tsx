import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { Pause, Play, Square, Mic, Phone, Users, FileText, X } from "lucide-react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Card, CardContent } from "../ui/card";
import { useMeetingTranscription } from "../../hooks/useMeetingTranscription";
import type { TranscriptSegment } from "../../hooks/useMeetingTranscription";
import type { SessionItem } from "../../types/electron";

const TYPE_LABELS: Record<string, string> = {
  dictation: "Dictation",
  client_call: "Client Call",
  meeting: "Meeting",
  deposition: "Deposition",
};

const STATUS_CONFIG = {
  connecting: { color: "bg-amber-400", label: "Connecting...", pulse: false },
  recording: { color: "bg-green-500", label: "Listening", pulse: true },
  paused: { color: "bg-orange-400", label: "Paused", pulse: false },
  stopping: { color: "bg-blue-400", label: "Finishing...", pulse: true },
} as const;

type RecordingPhase = keyof typeof STATUS_CONFIG;

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

interface LiveRecordingViewProps {
  sessionId: number;
  onRecordingComplete: (data: {
    transcript: string;
    segments: TranscriptSegment[];
    durationMs: number;
  }) => void;
  onCancel: () => void;
}

export default function LiveRecordingView({
  sessionId,
  onRecordingComplete,
  onCancel,
}: LiveRecordingViewProps) {
  const [session, setSession] = useState<SessionItem | null>(null);
  const [phase, setPhase] = useState<RecordingPhase>("connecting");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [stoppingRequested, setStoppingRequested] = useState(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mountedRef = useRef(true);

  const {
    isRecording,
    segments,
    transcript,
    micPartial,
    systemPartial,
    error,
    prepareTranscription,
    startTranscription,
    stopTranscription,
    sessionDiarizationEnabled,
    setSessionDiarizationEnabled,
  } = useMeetingTranscription();

  const segmentsRef = useRef(segments);
  segmentsRef.current = segments;
  const transcriptRef = useRef(transcript);
  transcriptRef.current = transcript;

  const wordCount = useMemo(
    () => segments.reduce((sum, s) => sum + s.text.split(/\s+/).filter(Boolean).length, 0),
    [segments]
  );

  const uniqueSpeakers = useMemo(() => {
    const seen = new Map<string, string>();
    for (const s of segments) {
      if (s.speaker && !seen.has(s.speaker)) {
        seen.set(s.speaker, s.speakerName || s.speaker);
      }
    }
    const speakers = Array.from(seen.entries()).map(([id, name]) => ({ id, name }));
    if (speakers.length === 0 && segments.length > 0) {
      speakers.push({ id: "speaker_0", name: "Speaker 1" });
    }
    return speakers;
  }, [segments]);

  // Load session metadata
  useEffect(() => {
    window.electronAPI?.getSession?.(sessionId).then((s) => {
      if (s) setSession(s);
    });
  }, [sessionId]);

  // Start recording on mount
  useEffect(() => {
    mountedRef.current = true;
    setSessionDiarizationEnabled(true);

    const start = async () => {
      try {
        await prepareTranscription();
        await startTranscription();
      } catch (err) {
        console.error("Failed to start transcription:", err);
      }
    };
    start();

    return () => {
      mountedRef.current = false;
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Track phase from isRecording state
  useEffect(() => {
    if (isRecording && phase === "connecting") {
      setPhase("recording");
    }
    if (!isRecording && stoppingRequested) {
      const finalTranscript = transcriptRef.current ||
        segmentsRef.current.map((s) => s.text).join(" ");
      onRecordingComplete({
        transcript: finalTranscript,
        segments: segmentsRef.current,
        durationMs: elapsedSeconds * 1000,
      });
    }
  }, [isRecording, stoppingRequested]);

  // Timer
  useEffect(() => {
    if (phase === "recording") {
      timerRef.current = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase]);

  // No rolling summary during recording — LLM competes with Whisper for GPU.
  // Summary is generated post-session in ProcessingView.

  const handlePauseResume = useCallback(async () => {
    if (phase === "recording") {
      await stopTranscription();
      setPhase("paused");
    } else if (phase === "paused") {
      setPhase("connecting");
      await startTranscription({ seedSegments: segmentsRef.current });
    }
  }, [phase, stopTranscription, startTranscription]);

  const handleEndAndSummarize = useCallback(async () => {
    setPhase("stopping");
    setStoppingRequested(true);
    if (timerRef.current) clearInterval(timerRef.current);
    try {
      await stopTranscription();
    } catch {}
  }, [stopTranscription]);

  const handleCancel = useCallback(async () => {
    try { await stopTranscription(); } catch {}
    onCancel();
  }, [stopTranscription, onCancel]);

  const statusConfig = STATUS_CONFIG[phase];
  const livePartial = micPartial || systemPartial;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2">
            <div className={`w-2.5 h-2.5 rounded-full ${statusConfig.color} ${statusConfig.pulse ? "animate-pulse" : ""}`} />
            <span className="text-xs font-medium text-muted-foreground">{statusConfig.label}</span>
          </div>
          <span className="text-border">|</span>
          <h1 className="text-sm font-semibold text-foreground truncate">
            {session?.name || "Recording..."}
          </h1>
          {session && (
            <Badge variant="outline" className="text-[10px] shrink-0">
              {TYPE_LABELS[session.session_type] || "Session"}
            </Badge>
          )}
        </div>
        <button
          onClick={handleCancel}
          className="text-muted-foreground hover:text-foreground transition-colors p-1"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Center content */}
      <div className="flex-1 flex flex-col items-center justify-center gap-5 px-5">
        {/* Timer */}
        <div className="text-center">
          <div className="text-6xl font-light tabular-nums tracking-tight text-foreground">
            {formatTimer(elapsedSeconds)}
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            {wordCount} word{wordCount !== 1 ? "s" : ""} transcribed
          </p>
        </div>



        {/* Live partial indicator */}
        {livePartial && phase === "recording" && (
          <p className="text-xs text-muted-foreground/50 italic animate-pulse max-w-md text-center truncate">
            {livePartial}
          </p>
        )}

        {/* Error */}
        {error && (
          <p className="text-xs text-destructive">{error}</p>
        )}
      </div>

      {/* Controls */}
      <div className="flex justify-center gap-3 px-5 py-5 border-t border-border">
        {phase !== "stopping" && (
          <>
            <Button
              variant="outline"
              size="lg"
              className="rounded-full w-14 h-14"
              onClick={handlePauseResume}
              disabled={phase === "connecting"}
            >
              {phase === "paused" ? (
                <Play className="w-5 h-5" />
              ) : (
                <Pause className="w-5 h-5" />
              )}
            </Button>
            <Button
              size="lg"
              className="rounded-full h-14 px-8 bg-destructive hover:bg-destructive/90 text-destructive-foreground gap-2"
              onClick={handleEndAndSummarize}
              disabled={phase === "connecting"}
            >
              <Square className="w-4 h-4" />
              End & Summarize
            </Button>
          </>
        )}
        {phase === "stopping" && (
          <p className="text-sm text-muted-foreground animate-pulse">Finishing transcription...</p>
        )}
      </div>
    </div>
  );
}
