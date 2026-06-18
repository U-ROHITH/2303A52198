/**
 * Shared loading / error / empty state views.
 *
 * Small, reusable presentational components so every list renders consistent
 * states. Error state offers a retry affordance.
 */
import { Alert, Box, Button, CircularProgress, Typography } from "@mui/material";
import InboxIcon from "@mui/icons-material/Inbox";

export function LoadingState({ label = "Loading notifications…" }: { label?: string }) {
  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      gap={1.5}
      py={6}
      role="status"
      aria-live="polite"
    >
      <CircularProgress />
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
    </Box>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <Alert
      severity="error"
      action={
        onRetry ? (
          <Button color="inherit" size="small" onClick={onRetry}>
            Retry
          </Button>
        ) : undefined
      }
    >
      {message}
    </Alert>
  );
}

export function EmptyState({
  message = "No notifications to show.",
}: {
  message?: string;
}) {
  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      gap={1}
      py={6}
      color="text.secondary"
    >
      <InboxIcon sx={{ fontSize: 40, opacity: 0.6 }} />
      <Typography variant="body2">{message}</Typography>
    </Box>
  );
}
