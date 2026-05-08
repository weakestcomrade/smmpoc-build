import { Suspense, lazy } from "react";

const SettingsPage = lazy(() => import("../SettingsPage"));

export default function PrivacyView() {
  return (
    <div className="flex flex-col h-full">
      <div className="px-8 py-4 border-b border-border">
        <h1 className="text-lg font-semibold text-foreground">Privacy</h1>
        <p className="text-xs text-muted-foreground mt-0.5">Permissions and privacy settings</p>
      </div>

      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="max-w-2xl mx-auto">
          <Suspense fallback={null}>
            <SettingsPage activeSection="privacyData" />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
