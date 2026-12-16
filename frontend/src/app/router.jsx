
import { Suspense } from "react"
import { createBrowserRouter } from "react-router-dom"

import RouteLoader from "../components/common/RouteLoader"
import MainLayout from "../components/layout/MainLayout"
import ProtectedRoute from "../features/auth/ProtectedRoute"
import {
  Analytics,
  Dashboard,
  Evaluation,
  KnowledgeBase,
  Login,
  Playground,
  RAGChat,
  Settings,
} from "./lazyPages"

export const router = createBrowserRouter([
  {
    path: "/login",
    element: (
      <Suspense fallback={<RouteLoader fullScreen />}>
        <Login />
      </Suspense>
    ),
  },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <MainLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: (
          <Suspense fallback={<RouteLoader />}>
            <Dashboard />
          </Suspense>
        ),
      },
      {
        path: "playground",
        element: (
          <Suspense fallback={<RouteLoader />}>
            <Playground />
          </Suspense>
        ),
      },
      {
        path: "rag",
        element: (
          <Suspense fallback={<RouteLoader />}>
            <RAGChat />
          </Suspense>
        ),
      },
      {
        path: "knowledge-base",
        element: (
          <Suspense fallback={<RouteLoader />}>
            <KnowledgeBase />
          </Suspense>
        ),
      },
      {
        path: "evaluation",
        element: (
          <Suspense fallback={<RouteLoader />}>
            <Evaluation />
          </Suspense>
        ),
      },
      {
        path: "analytics",
        element: (
          <Suspense fallback={<RouteLoader />}>
            <Analytics />
          </Suspense>
        ),
      },
      {
        path: "settings",
        element: (
          <Suspense fallback={<RouteLoader />}>
            <Settings />
          </Suspense>
        ),
      },
    ],
  },
])
