import { adminConfig } from "@/config";
import type { SettingChange } from "@/features/settings/admin-queries";
import { formatDateTime } from "@/lib/format";
import { fillMessage } from "@/lib/whatsapp/link";

const copy = adminConfig.settings;

/** "Last changed {date} by {name}" under a settings form. */
export function changeText(change: SettingChange) {
  if (!change) return copy.neverChanged;
  const date = formatDateTime(change.at);
  return change.by
    ? fillMessage(copy.changed, { date, name: change.by })
    : fillMessage(copy.changedNoName, { date });
}
