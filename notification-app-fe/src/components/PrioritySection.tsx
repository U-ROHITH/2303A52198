/**
 * Priority Inbox section — renders the Top-N ranked notifications.
 *
 * Consumes `usePriorityNotifications` and reuses NotificationCard with a rank
 * badge. Handles its own loading/error/empty states.
 */
import { Box, Paper, Stack, Typography } from "@mui/material";
import StarsIcon from "@mui/icons-material/Stars";
import { usePriorityNotifications } from "../hooks/usePriorityNotifications";
import { NotificationCard } from "./NotificationCard";
import { EmptyState, ErrorState, LoadingState } from "./states/StateViews";
import { markAsRead, useReadIds } from "../state/readStore";

export interface PrioritySectionProps {
  topN?: number;
}

export function PrioritySection({ topN = 10 }: PrioritySectionProps) {
  const { priority, loading, error } = usePriorityNotifications(topN);
  const readIds = useReadIds();

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, sm: 3 },
        mb: 4,
        border: 1,
        borderColor: "divider",
        background:
          "linear-gradient(135deg, rgba(55,48,163,0.06), rgba(217,119,6,0.05))",
      }}
    >
      <Stack direction="row" alignItems="center" spacing={1} mb={2}>
        <StarsIcon color="secondary" />
        <Typography variant="h6">Priority Inbox</Typography>
        <Typography variant="caption" color="text.secondary">
          Top {topN} · Placement &gt; Result &gt; Event
        </Typography>
      </Stack>

      {loading && <LoadingState label="Ranking priority notifications…" />}
      {!loading && error && <ErrorState message={error} />}
      {!loading && !error && priority.length === 0 && (
        <EmptyState message="No priority notifications yet." />
      )}

      {!loading && !error && priority.length > 0 && (
        <Stack spacing={1.5}>
          {priority.map((notification, index) => (
            <Box key={notification.id}>
              <NotificationCard
                notification={notification}
                read={readIds.has(notification.id)}
                onRead={markAsRead}
                rank={index + 1}
              />
            </Box>
          ))}
        </Stack>
      )}
    </Paper>
  );
}
