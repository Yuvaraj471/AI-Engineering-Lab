import api from "../../services/api"
import { getDashboardMetrics } from "../../services/dashboardService"

export const getAnalyticsMetrics = async () => {
  return getDashboardMetrics()
}

export const getRequestHistory = async ({
  skip = 0,
  limit = 10,
  difficulty = "",
  topic = "",
} = {}) => {
  const params = { skip, limit }

  if (difficulty) {
    params.difficulty = difficulty
  }

  if (topic.trim()) {
    params.topic = topic.trim()
  }

  const response = await api.get("/history", { params })
  return response.data
}
