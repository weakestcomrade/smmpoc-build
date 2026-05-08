import { useSettingsStore } from "../../stores/settingsStore";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "he", label: "Hebrew" },
];

export default function LanguageView() {
  const summaryLanguage = useSettingsStore((s) => s.summaryLanguage);
  const setSummaryLanguage = useSettingsStore((s) => s.setSummaryLanguage);

  return (
    <div className="flex flex-col h-full">
      <div className="px-8 py-4 border-b border-border">
        <h1 className="text-lg font-semibold text-foreground">Language</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Set the language for summaries and cleanup
        </p>
      </div>

      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="max-w-md space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Summary Language
            </label>
            <p className="text-xs text-muted-foreground mb-3">
              The language summaries, rolling summaries, and cleanup will be generated in.
              Transcription language is detected automatically.
            </p>
            <Select value={summaryLanguage === "auto" ? "en" : summaryLanguage} onValueChange={setSummaryLanguage}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((l) => (
                  <SelectItem key={l.value} value={l.value}>
                    {l.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </div>
  );
}
