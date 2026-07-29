import { Suspense, useEffect } from "react";
import { useDispatch } from "react-redux";
import { Outlet, useLocation } from "react-router-dom";
import { Box } from "@mui/material";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { closeSidebar } from "@/redux/slices/layoutSlice";
import useResponsive from "@/hooks/useResponsive";
import { HEADER_HEIGHT } from "@/constants/layout";

/**
 * Persistent app shell for every protected route. Feature pages (Module 6
 * onward) are added as sibling <Route> children under this layout in
 * AppRouter - they only ever need to render their own content into <Outlet/>.
 */
const DashboardLayout = () => {
  const dispatch = useDispatch();
  const location = useLocation();
  const { isMobile } = useResponsive();

  // Mobile drawer is an overlay - close it automatically after navigating.
  useEffect(() => {
    if (isMobile) dispatch(closeSidebar());
  }, [location.pathname, isMobile, dispatch]);

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      <Header />
      <Sidebar />

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,

          // Remove this line
          // ml: `${contentMarginLeft}px`,

          mt: `${HEADER_HEIGHT}px`,
          height: `calc(100vh - ${HEADER_HEIGHT}px)`,
          overflowY: "auto",
          bgcolor: "background.default",
          p: { xs: 2, sm: 3 },
        }}
      >
        <Suspense fallback={<LoadingSpinner label="Loading..." />}>
          <Outlet />
        </Suspense>
      </Box>
    </Box>
  );
};

export default DashboardLayout;
