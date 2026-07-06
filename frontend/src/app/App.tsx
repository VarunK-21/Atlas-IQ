import { lazy, Suspense, type ReactNode } from "react";
import { RouterProvider, createBrowserRouter } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider } from "../auth/AuthProvider";
import { ProtectedRoute } from "../auth/ProtectedRoute";
import { AppShell } from "../components/layout/AppShell";
import { PageSkeleton } from "../components/loading/PageSkeleton";
import {
  ForbiddenPage,
  NotFoundPage,
  OfflinePage,
  RouteErrorPage,
  UnauthorizedPage,
} from "../pages/ErrorPages";

const ChatsPage = lazy(() =>
  import("../pages/ChatsPage").then((module) => ({ default: module.ChatsPage })),
);
const CollectionsPage = lazy(() =>
  import("../pages/CollectionsPage").then((module) => ({
    default: module.CollectionsPage,
  })),
);
const DashboardPage = lazy(() =>
  import("../pages/DashboardPage").then((module) => ({
    default: module.DashboardPage,
  })),
);
const DocumentsPage = lazy(() =>
  import("../pages/DocumentsPage").then((module) => ({
    default: module.DocumentsPage,
  })),
);
const DocumentViewerPage = lazy(() =>
  import("../pages/DocumentViewerPage").then((module) => ({
    default: module.DocumentViewerPage,
  })),
);
const LoginPage = lazy(() =>
  import("../pages/LoginPage").then((module) => ({ default: module.LoginPage })),
);
const ProfilePage = lazy(() =>
  import("../pages/ProfilePage").then((module) => ({
    default: module.ProfilePage,
  })),
);

function withSuspense(element: ReactNode) {
  return <Suspense fallback={<PageSkeleton />}>{element}</Suspense>;
}

const router = createBrowserRouter([
  {
    path: "/login",
    element: withSuspense(<LoginPage />),
    errorElement: <RouteErrorPage />,
  },
  {
    element: <ProtectedRoute />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: withSuspense(<DashboardPage />) },
          { path: "collections", element: withSuspense(<CollectionsPage />) },
          { path: "documents", element: withSuspense(<DocumentsPage />) },
          {
            path: "documents/:documentId/view",
            element: withSuspense(<DocumentViewerPage />),
          },
          { path: "chats", element: withSuspense(<ChatsPage />) },
          { path: "profile", element: withSuspense(<ProfilePage />) },
          { path: "403", element: <ForbiddenPage /> },
          { path: "401", element: <UnauthorizedPage /> },
          { path: "offline", element: <OfflinePage /> },
          { path: "*", element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);

export function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
      <Toaster
        position="top-right"
        richColors
        toastOptions={{
          style: {
            background: "rgba(17, 18, 23, 0.92)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            color: "#e5e1e4",
          },
        }}
      />
    </AuthProvider>
  );
}
