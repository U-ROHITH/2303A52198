/**
 * Reusable pagination control wrapping MUI Pagination with app conventions.
 */
import { Box, Pagination } from "@mui/material";

export interface NotificationPaginationProps {
  page: number;
  count: number;
  disabled?: boolean;
  onChange: (page: number) => void;
}

export function NotificationPagination({
  page,
  count,
  disabled,
  onChange,
}: NotificationPaginationProps) {
  if (count <= 1) return null;

  return (
    <Box display="flex" justifyContent="center" mt={4}>
      <Pagination
        count={count}
        page={page}
        disabled={disabled}
        onChange={(_event, next) => onChange(next)}
        color="primary"
        shape="rounded"
        siblingCount={0}
        boundaryCount={1}
        aria-label="Notifications pagination"
      />
    </Box>
  );
}
