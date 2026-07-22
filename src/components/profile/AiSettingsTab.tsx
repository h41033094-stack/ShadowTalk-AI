import { ChatAIPreferencesCard } from "./ChatAIPreferencesCard";
import { CustomInstructionsProfileCard } from "./CustomInstructionsProfileCard";
import { OfflineAISettings } from "./OfflineAISettings";
import { PryvantisModelPanel } from "./PryvantisModelPanel";

import { SettingsStagger } from "@/components/settings/SettingsStagger";
import { QuickOfflineModelsCard } from "./QuickOfflineModelsCard";

export function AiSettingsTab() {
  return (
    <SettingsStagger className="space-y-6">
      <ChatAIPreferencesCard />
      <CustomInstructionsProfileCard />
      <QuickOfflineModelsCard />
      <OfflineAISettings />
      <PryvantisModelPanel />
    </SettingsStagger>
  );
}
