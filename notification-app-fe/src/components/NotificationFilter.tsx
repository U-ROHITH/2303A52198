/**
 * Reusable notification type filter.
 *
 * Controlled component: parent owns the selected value and is notified on
 * change. Renders as a wrap-friendly toggle group (responsive on mobile).
 */
import { ToggleButton, ToggleButtonGroup } from "@mui/material";
import {
  NOTIFICATION_TYPES,
  type NotificationTypeFilter,
} from "../types/notification";

const OPTIONS: NotificationTypeFilter[] = ["All", ...NOTIFICATION_TYPES];

export interface NotificationFilterProps {
  value: NotificationTypeFilter;
  onChange: (value: NotificationTypeFilter) => void;
  disabled?: boolean;
}

export function NotificationFilter({
  value,
  onChange,
  disabled,
}: NotificationFilterProps) {
  return (
    <ToggleButtonGroup
      value={value}
      exclusive
      size="small"
      color="primary"
      disabled={disabled}
      aria-label="Filter notifications by type"
      onChange={(_event, next: NotificationTypeFilter | null) => {
        // Ignore deselection (null) so a filter is always active.
        if (next !== null) onChange(next);
      }}
      sx={{ flexWrap: "wrap", gap: 0.5 }}
    >
      {OPTIONS.map((type) => (
        <ToggleButton
          key={type}
          value={type}
          sx={{ textTransform: "none", px: 2 }}
        >
          {type}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
