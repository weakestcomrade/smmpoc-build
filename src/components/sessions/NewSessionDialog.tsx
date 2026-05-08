import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { addSession, setActiveSessionId } from "../../stores/sessionStore";

const SESSION_TYPES = [
  { value: "dictation", label: "Dictation" },
  { value: "client_call", label: "Client Call" },
  { value: "meeting", label: "Meeting" },
  { value: "deposition", label: "Deposition" },
];

interface NewSessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSessionCreated?: (id: number) => void;
}

export default function NewSessionDialog({ open, onOpenChange, onSessionCreated }: NewSessionDialogProps) {
  const [name, setName] = useState("");
  const [sessionType, setSessionType] = useState("dictation");
  const [clientName, setClientName] = useState("");
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    setCreating(true);
    try {
      const autoName =
        name.trim() ||
        `${SESSION_TYPES.find((t) => t.value === sessionType)?.label} - ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;

      const result = await window.electronAPI.createSession(
        autoName,
        sessionType,
        clientName.trim() || null
      );

      if (result.success && result.session) {
        addSession(result.session);
        setName("");
        setSessionType("dictation");
        setClientName("");
        if (onSessionCreated) {
          onSessionCreated(result.session.id);
        } else {
          onOpenChange(false);
        }
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New Session</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Session Name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Auto-generated if blank"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Type</label>
            <Select value={sessionType} onValueChange={setSessionType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SESSION_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Client Name</label>
            <Input
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Optional"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={creating}>
              {creating ? "Starting..." : "Start"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
