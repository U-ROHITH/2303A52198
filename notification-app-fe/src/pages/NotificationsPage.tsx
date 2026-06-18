/**
 * Notifications page — composes the full Stage-2 experience:
 * priority inbox, type filter, paginated "all notifications" list with
 * read/unread distinction, and loading/error/empty states. Responsive across
 * mobile and desktop.
 */
import { useEffect, useMemo } from "react";
import {
  Badge,
  Button,
  Container,
  Divider,
  Stack,
  Typography,
} from "@mui/material";
import NotificationsIcon from "@mui/icons-material/Notifications";
import DoneAllIcon from "@mui/icons-material/DoneAll";

import { NotificationCard } from "../components/NotificationCard";
import { NotificationFilter } from "../components/NotificationFilter";
import { NotificationPagination } from "../components/NotificationPagination";
import { PrioritySection } from "../components/PrioritySection";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/states/StateViews";
import { useNotifications } from "../hooks/useNotifications";
import { markAllAsRead, markAsRead, useReadIds } from "../state/readStore";
import { logInfo } from "../middleware";

export function NotificationsPage() {
  const {
    notifications,
    totalPages,
    page,
    filter,
    loading,
    error,
    setPage,
    setFilter,
    reload,
  } = useNotifications(10);
  const readIds = useReadIds();

  // Component mount lifecycle log.
  useEffect(() => {
    logInfo("page", "NotificationsPage mounted");
    return () => logInfo("page", "NotificationsPage unmounted");
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readIds.has(n.id)).length,
    [notifications, readIds],
  );

  const showList = !loading && !error && notifications.length > 0;
  const showEmpty = !loading && !error && notifications.length === 0;

  return (
    <Container maxWidth="md" sx={{ px: { xs: 2, sm: 3 }, py: { xs: 3, sm: 5 } }}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={1.5}
        mb={3}
        flexWrap="wrap"
        useFlexGap
      >
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Badge badgeContent={unreadCount} color="secondary" max={99}>
            <NotificationsIcon sx={{ fontSize: 30 }} color="primary" />
          </Badge>
          <Typography variant="h5">Notifications</Typography>
        </Stack>
        <Button
          size="small"
          startIcon={<DoneAllIcon />}
          disabled={unreadCount === 0}
          onClick={() => markAllAsRead(notifications.map((n) => n.id))}
        >
          Mark all read
        </Button>
      </Stack>

      <Divider sx={{ mb: 3 }} />

      <PrioritySection topN={10} />

      <Stack
        direction={{ xs: "column", sm: "row" }}
        alignItems={{ xs: "stretch", sm: "center" }}
        justifyContent="space-between"
        spacing={1.5}
        mb={2}
      >
        <Typography variant="h6">All notifications</Typography>
        <NotificationFilter
          value={filter}
          onChange={setFilter}
          disabled={loading}
        />
      </Stack>

      {loading && <LoadingState />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {showEmpty && (
        <EmptyState
          message={
            filter === "All"
              ? "No notifications found."
              : `No ${filter} notifications found.`
          }
        />
      )}

      {showList && (
        <Stack spacing={1.5}>
          {notifications.map((notification) => (
            <NotificationCard
              key={notification.id}
              notification={notification}
              read={readIds.has(notification.id)}
              onRead={markAsRead}
            />
          ))}
        </Stack>
      )}

      <NotificationPagination
        page={page}
        count={totalPages}
        disabled={loading}
        onChange={setPage}
      />
    </Container>
  );
}
