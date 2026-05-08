import { useState, Suspense, lazy } from "react";
import { AudioLines, Brain } from "lucide-react";

const SettingsPage = lazy(() => import("../SettingsPage"));

const TABS = [
  { id: "speechToText", label: "Speech to Text", icon: AudioLines },
  { id: "llms", label: "Summarization", icon: Brain },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function AIModelsView() {
  const [activeTab, setActiveTab] = useState<TabId>("speechToText");

  return (
    <div className="flex flex-col h-full">
      <div className="px-8 py-4 border-b border-border">
        <h1 className="text-lg font-semibold text-foreground">AI Models</h1>
        <div className="flex gap-1 mt-3">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md transition-colors ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="max-w-2xl mx-auto">
          <Suspense fallback={null}>
            <SettingsPage activeSection={activeTab} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
