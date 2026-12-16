import api from "../../services/api"

export const askRagQuestion = async ({ question, limit = 5 }) => {
  const response = await api.post("/rag/ask", {
    question,
    limit,
  })
  return response.data
}
