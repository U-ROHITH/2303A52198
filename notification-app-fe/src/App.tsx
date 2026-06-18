import { useEffect } from "react";
import { Box, CssBaseline, ThemeProvider } from "@mui/material";
import { theme } from "./theme";
import { NotificationsPage } from "./pages/NotificationsPage";
import { logInfo } from "./middleware";

export default function App() {
  useEffect(() => {
    logInfo("component", "App initialized");
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
        <NotificationsPage />
      </Box>
    </ThemeProvider>
  );
}
