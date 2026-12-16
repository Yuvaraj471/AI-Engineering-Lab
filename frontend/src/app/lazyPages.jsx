import { lazy } from "react"

export const Login = lazy(() => import("../features/auth/Login"))
export const Dashboard = lazy(() => import("../features/dashboard/Dashboard"))
export const Playground = lazy(() => import("../features/playground/Playground"))
export const RAGChat = lazy(() => import("../features/rag/RAGChat"))
export const KnowledgeBase = lazy(
  () => import("../features/knowledge-base/KnowledgeBase"),
)
export const Evaluation = lazy(() => import("../features/evaluation/Evaluation"))
export const Analytics = lazy(() => import("../features/analytics/Analytics"))
export const Settings = lazy(() => import("../features/settings/Settings"))
