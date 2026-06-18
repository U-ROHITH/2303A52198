import { createTheme } from "@mui/material/styles";
import type { NotificationType } from "./types/notification";

/**
 * App theme. A restrained, intentional palette (deep indigo primary, warm amber
 * accent) with a clear type scale — not stock MUI defaults.
 */
export const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#3730a3" },
    secondary: { main: "#d97706" },
    background: { default: "#f5f6fb", paper: "#ffffff" },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily:
      '"Inter", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif',
    h5: { fontWeight: 700, letterSpacing: -0.3 },
    h6: { fontWeight: 700 },
    subtitle2: { fontWeight: 600 },
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: "none" },
      },
    },
  },
});

/** Semantic colour per notification type, used by chips and card accents. */
export const TYPE_COLOR: Record<
  NotificationType,
  "primary" | "success" | "info"
> = {
  Placement: "primary",
  Result: "success",
  Event: "info",
};
