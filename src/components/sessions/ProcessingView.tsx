import { useEffect, useState, useRef } from "react";
import { Save, Sparkles, Brain, CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { Button } from "../ui/button";
import { updateSessionInStore, removeSession } from "../../stores/sessionStore";
import type { TranscriptSegment } from "../../hooks/useMeetingTranscription";

const MIN_WORDS = 15;

const STEPS = [
  { title: "Generating summary", icon: Brain },
  { title: "Complete", icon: CheckCircle2 },
];

interface ProcessingViewProps {
  sessionId: number;
  transcriptData: {
    transcript: string;
    segments: TranscriptSegment[];
    durationMs: number;
  };
  onComplete: () => void;
  onCancel: () => void;
}

export default function ProcessingView({
  sessionId,
  transcriptData,
  onComplete,
  onCancel,
}: ProcessingViewProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [insufficientContent, setInsufficientContent] = useState(false);
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    const run = async () => {
      try {
        // Check minimum word count
        const allText = transcriptData.segments.length > 0
          ? transcriptData.segments.map((s) => s.text).join(" ")
          : transcriptData.transcript;
        const wordCount = allText.trim().split(/\s+/).filter(Boolean).length;
        if (wordCount < MIN_WORDS) {
          await window.electronAPI.deleteSession(sessionId);
          removeSession(sessionId);
          setInsufficientContent(true);
          return;
        }

        // Save raw transcript (silent, no step indicator)
        const serialized = transcriptData.segments.length > 0
          ? transcriptData.segments
              .map((s) => {
                const speaker = s.speakerName || s.speaker || "";
                return speaker ? `[${speaker}]: ${s.text}` : s.text;
              })
              .join("\n")
          : transcriptData.transcript;

        await window.electronAPI.updateSession(sessionId, {
          raw_transcript: serialized,
          audio_duration_ms: transcriptData.durationMs,
          status: "processing",
        } as any);
        updateSessionInStore(sessionId, {
          raw_transcript: serialized,
          audio_duration_ms: transcriptData.durationMs,
          status: "processing",
        });

        await window.electronAPI.updateSession(sessionId, {
          transcript: serialized,
        } as any);
        updateSessionInStore(sessionId, { transcript: serialized });

        // Step 1: Generate summary
        setCurrentStep(0);
        const { getSettings } = await import("../../stores/settingsStore");
        const settings = getSettings();
        const language = settings.summaryLanguage || "auto";
        const modelId = settings.cleanupModel || "";
        const result = await window.electronAPI.generateSessionSummary(sessionId, language, modelId);
        if (result?.success && result.summary) {
          updateSessionInStore(sessionId, {
            summary: JSON.stringify(result.summary),
            status: "draft",
          });
        } else {
          updateSessionInStore(sessionId, { status: "draft" });
        }

        // Step 2: Done
        setCurrentStep(1);
        await new Promise((r) => setTimeout(r, 800));
        onComplete();
      } catch (err: any) {
        setError(err.message || "Processing failed");
        updateSessionInStore(sessionId, { status: "draft" });
        setTimeout(onComplete, 2000);
      }
    };

    run();
  }, [sessionId, transcriptData, onComplete]);

  if (insufficientContent) {
    return (
      <div className="flex flex-col h-full items-center justify-center px-5">
        <div className="w-full max-w-sm text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7 text-destructive" />
          </div>
          <h2 className="text-lg font-semibold text-foreground">Not Enough Content</h2>
          <p className="text-sm text-muted-foreground">
            The recording didn't capture enough speech to generate a summary. At least {MIN_WORDS} words are needed.
          </p>
          <div className="pt-2">
            <Button onClick={onCancel}>Try Again</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full items-center justify-center px-5">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Loader2 className="w-7 h-7 text-primary animate-spin" />
          </div>
          <h2 className="text-lg font-semibold text-foreground">Processing Session</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Analyzing your recording locally
          </p>
        </div>

        <div className="space-y-3">
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            const isActive = i === currentStep;
            const isDone = i < currentStep;

            return (
              <div
                key={step.title}
                className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                  isActive ? "bg-primary/5 border border-primary/20" :
                  isDone ? "bg-muted/50" : "opacity-40"
                }`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  isDone ? "bg-green-500/10" :
                  isActive ? "bg-primary/10" : "bg-muted"
                }`}>
                  {isActive ? (
                    <Loader2 className="w-4 h-4 text-primary animate-spin" />
                  ) : isDone ? (
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                  ) : (
                    <Icon className="w-4 h-4 text-muted-foreground" />
                  )}
                </div>
                <span className={`text-sm ${
                  isActive ? "font-medium text-foreground" :
                  isDone ? "text-muted-foreground" : "text-muted-foreground"
                }`}>
                  {step.title}
                </span>
              </div>
            );
          })}
        </div>

        {error && (
          <p className="text-xs text-destructive text-center mt-4">{error}</p>
        )}
      </div>
    </div>
  );
}
