import { useState, useEffect } from "react";
import { Mic, AlertCircle, Download } from "lucide-react";
import { Button } from "../ui/button";
import SessionDetailView from "./SessionDetailView";
import NewSessionDialog from "./NewSessionDialog";
import LiveRecordingView from "./LiveRecordingView";
import ProcessingView from "./ProcessingView";
import type { TranscriptSegment } from "../../hooks/useMeetingTranscription";

interface ProcessingData {
  sessionId: number;
  transcript: string;
  segments: TranscriptSegment[];
  durationMs: number;
}

export default function SessionsView() {
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [recordingSessionId, setRecordingSessionId] = useState<number | null>(null);
  const [processingData, setProcessingData] = useState<ProcessingData | null>(null);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [modelsReady, setModelsReady] = useState<{ stt: boolean; llm: boolean } | null>(null);

  useEffect(() => {
    const checkModels = async () => {
      let stt = false;
      let llm = false;

      try {
        const whisperResult = await window.electronAPI?.listWhisperModels?.();
        if (whisperResult?.success) {
          stt = whisperResult.models.some((m: any) => m.downloaded);
        }
      } catch {}

      try {
        const llmModels = await window.electronAPI?.modelGetAll?.();
        if (Array.isArray(llmModels)) {
          llm = llmModels.some((m: any) => m.downloaded || m.isDownloaded);
        }
      } catch {}

      setModelsReady({ stt, llm });
    };
    checkModels();
  }, []);

  if (recordingSessionId !== null) {
    return (
      <LiveRecordingView
        sessionId={recordingSessionId}
        onRecordingComplete={(data) => {
          setProcessingData({ sessionId: recordingSessionId, ...data });
          setRecordingSessionId(null);
        }}
        onCancel={() => setRecordingSessionId(null)}
      />
    );
  }

  if (processingData !== null) {
    return (
      <ProcessingView
        sessionId={processingData.sessionId}
        transcriptData={processingData}
        onComplete={() => {
          setSelectedSessionId(processingData.sessionId);
          setProcessingData(null);
        }}
        onCancel={() => setProcessingData(null)}
      />
    );
  }

  if (selectedSessionId !== null) {
    return (
      <SessionDetailView
        sessionId={selectedSessionId}
        onBack={() => setSelectedSessionId(null)}
      />
    );
  }

  const bothReady = modelsReady?.stt && modelsReady?.llm;
  const missingModels: string[] = [];
  if (modelsReady && !modelsReady.stt) missingModels.push("Speech to Text");
  if (modelsReady && !modelsReady.llm) missingModels.push("Summarization");

  return (
    <>
      <div className="flex flex-col h-full">
        <div className="px-5 py-4 border-b border-border">
          <h1 className="text-lg font-semibold text-foreground">Listen</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Listen and summarize</p>
        </div>
        <div className="flex-1 flex items-center justify-center">
          {modelsReady === null ? (
            <p className="text-sm text-muted-foreground">Checking models...</p>
          ) : bothReady ? (
            <button
              onClick={() => setShowNewDialog(true)}
              className="group flex flex-col items-center gap-4"
            >
              <div className="w-28 h-28 rounded-full bg-primary flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:scale-105 transition-all duration-200">
                <Mic className="w-12 h-12 text-primary-foreground" />
              </div>
              <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                Start a Session
              </span>
            </button>
          ) : (
            <div className="flex flex-col items-center gap-4 max-w-xs text-center">
              <div className="w-16 h-16 rounded-full bg-amber-500/10 flex items-center justify-center">
                <Download className="w-7 h-7 text-amber-500" />
              </div>
              <h3 className="text-sm font-semibold text-foreground">Models Required</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Download the {missingModels.join(" and ")} {missingModels.length === 1 ? "model" : "models"} from
                the <span className="font-medium text-foreground">AI Models</span> tab before starting a session.
              </p>
            </div>
          )}
        </div>
      </div>
      <NewSessionDialog
        open={showNewDialog}
        onOpenChange={setShowNewDialog}
        onSessionCreated={(id) => {
          setShowNewDialog(false);
          setRecordingSessionId(id);
        }}
      />
    </>
  );
}
