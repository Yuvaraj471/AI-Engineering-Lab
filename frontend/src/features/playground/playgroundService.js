
import api from "../../services/api"

export const generatePlaygroundResponse = async (message, difficulty) => {
  const response = await api.post("/playground/generate", {
    message,
    difficulty,
  })

  return response.data
}

export const createConversation = async (message, difficulty) => {
  const response = await api.post("/playground/conversations", {
    message,
    difficulty,
  })

  return response.data
}

export const getConversations = async () => {
  const response = await api.get("/playground/conversations")

  return response.data
}

export const getConversation = async (conversationId) => {
  const response = await api.get(
    `/playground/conversations/${conversationId}`,
  )

  return response.data
}

export const sendConversationMessage = async (
  conversationId,
  message,
) => {
  const response = await api.post(
    `/playground/conversations/${conversationId}/messages`,
    { message },
  )

  return response.data
}

export const deleteConversation = async (conversationId) => {
  await api.delete(`/playground/conversations/${conversationId}`)
}
