/**
 * Reusable notification card.
 *
 * Presentational: receives a notification + read state and renders it. Read vs
 * unread is distinguished by a left accent bar, weight, and a subtle dot. An
 * optional priority rank badge is shown in the priority section.
 */
import { memo } from "react";
import {
  Box,
  Card,
  CardActionArea,
  Chip,
  Stack,
  Typography,
} from "@mui/material";
import CircleIcon from "@mui/icons-material/Circle";
import type { Notification } from "../types/notification";
import { relativeTime } from "../utils/datetime";
import { TYPE_COLOR } from "../theme";

export interface NotificationCardProps {
  notification: Notification;
  read: boolean;
  onRead: (id: string) => void;
  /** 1-based rank shown as a badge in the priority list. */
  rank?: number;
}

function NotificationCardImpl({
  notification,
  read,
  onRead,
  rank,
}: NotificationCardProps) {
  const color = TYPE_COLOR[notification.type];

  return (
    <Card
      variant="outlined"
      sx={{
        borderLeft: 4,
        borderLeftColor: read ? "divider" : `${color}.main`,
        bgcolor: read ? "background.default" : "background.paper",
        transition: "box-shadow 150ms ease, transform 150ms ease",
        "&:hover": { boxShadow: 3, transform: "translateY(-1px)" },
      }}
    >
      <CardActionArea
        onClick={() => onRead(notification.id)}
        sx={{ p: 2, alignItems: "flex-start" }}
        aria-label={`${read ? "Read" : "Unread"} ${notification.type} notification`}
      >
        <Stack
          direction="row"
          spacing={1}
          alignItems="center"
          flexWrap="wrap"
          useFlexGap
          mb={0.75}
        >
          {rank !== undefined && (
            <Chip
              size="small"
              label={`#${rank}`}
              color="secondary"
              sx={{ fontWeight: 700 }}
            />
          )}
          <Chip size="small" label={notification.type} color={color} />
          {!read && (
            <CircleIcon
              sx={{ fontSize: 10, color: `${color}.main` }}
              aria-hidden
            />
          )}
          <Box flexGrow={1} />
          <Typography variant="caption" color="text.secondary">
            {relativeTime(notification.timestampMs)}
          </Typography>
        </Stack>

        <Typography
          variant="body1"
          sx={{ fontWeight: read ? 400 : 600, color: "text.primary" }}
        >
          {notification.message || "(no message)"}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {notification.timestamp}
        </Typography>
      </CardActionArea>
    </Card>
  );
}

export const NotificationCard = memo(NotificationCardImpl);
