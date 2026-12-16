
import { Suspense, lazy, useEffect, useRef, useState } from "react"
import {
  Sparkles,
  Loader2,
  AlertCircle,
  BookOpen,
  Lightbulb,
  Trash2,
  Copy,
  Check,
  Plus,
  Send,
  MessageSquare,
  Clock3,
  RotateCcw,
  X,
  Bot,
  User,
  ChevronDown,
  ChevronUp,
  Terminal,
} from "lucide-react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

import {
  createConversation,
  getConversations,
  getConversation,
  sendConversationMessage,
  deleteConversation,
} from "./playgroundService"

import { Button } from "../../components/ui/button"

const FloatingCoin = lazy(() => import("../../components/3d/FloatingCoin"))

function EmptyCoinFallback() {
  return (
    <div className="flex h-16 w-16 items-center justify-center rounded-full border border-arcade-accent/35 bg-arcade-accent/10">
      <Sparkles className="h-7 w-7 text-arcade-accent" />
    </div>
  )
}

function parseAssistantContent(content) {
  if (typeof content !== "string") {
    return content || {}
  }

  try {
    return JSON.parse(content)
  } catch {
    return {
      topic: "AI Response",
      explanation: content,
      key_points: [],
      difficulty: "",
    }
  }
}

function getErrorMessage(err) {
  const status = err.response?.status

  if (status === 401) {
    return "Your dashboard session has expired. Please log in again."
  }

  if (status === 429) {
    return "Rate limit reached. Please wait before trying again."
  }

  if (status === 502) {
    return "The AI service is temporarily unavailable. Please try again."
  }

  return (
    err.response?.data?.detail ||
    "Something went wrong. Please try again."
  )
}

function AssistantMessage({ message, onCopy, copied }) {
  const response = parseAssistantContent(message.content)

  return (
    <article className="arcade-panel mr-auto w-full max-w-full space-y-5 rounded-xl border-arcade-accent/30 border-l-2 border-l-arcade-accent p-5 sm:max-w-[92%]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-arcade-border pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md border border-arcade-accent/35 bg-arcade-bg">
            <Bot className="h-4 w-4 text-arcade-accent" />
          </div>
          <div>
            <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-arcade-accent">
              AI CORE // RESPONSE
            </p>
            <h3 className="text-xs font-semibold text-arcade-text-muted">
              Structured Explanation
            </h3>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onCopy(message.id, response)}
        >
          {copied ? (
            <>
              <Check className="mr-1.5 h-3.5 w-3.5 text-green-400" />
              Copied
            </>
          ) : (
            <>
              <Copy className="mr-1.5 h-3.5 w-3.5" />
              Copy response
            </>
          )}
        </Button>
      </div>

      {response.topic && (
        <div className="space-y-1.5 rounded-lg border border-arcade-border bg-arcade-bg/65 px-4 py-3">
          <h4 className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-widest text-arcade-secondary">
            <BookOpen className="h-3.5 w-3.5 text-arcade-accent" />
            TOPIC
          </h4>
          <p className="text-base font-bold text-arcade-text-bright sm:text-lg">
            {response.topic}
          </p>
        </div>
      )}

      <div className="space-y-2.5">
        <h4 className="font-mono text-[10px] font-bold tracking-widest text-arcade-text-muted">
          EXPLANATION
        </h4>

        <div className="arcade-markdown max-w-none">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {response.explanation || ""}
          </ReactMarkdown>
        </div>
      </div>

      {response.key_points?.length > 0 && (
        <div className="space-y-3 rounded-lg border border-arcade-border bg-arcade-card/60 p-4">
          <h4 className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-arcade-secondary">
            <Lightbulb className="h-4 w-4 text-arcade-accent" />
            KEY POINTS
          </h4>

          <ul className="list-inside list-disc space-y-2 text-sm leading-6 text-arcade-text">
            {response.key_points.map((point, index) => (
              <li key={index}>{point}</li>
            ))}
          </ul>
        </div>
      )}

      {response.difficulty && (
        <div className="flex items-center justify-between border-t border-arcade-border pt-3">
          <span className="font-mono text-[10px] tracking-widest text-arcade-text-muted">
            DIFFICULTY LEVEL
          </span>
          <span className="rounded-full border border-arcade-accent/35 bg-arcade-accent/10 px-3 py-1 font-mono text-[11px] font-semibold text-arcade-secondary">
            {response.difficulty}
          </span>
        </div>
      )}
    </article>
  )
}

export default function Playground() {
  const [message, setMessage] = useState("")
  const [difficulty, setDifficulty] = useState("Beginner")

  const [conversations, setConversations] = useState([])
  const [activeConversation, setActiveConversation] = useState(null)

  const [error, setError] = useState("")
  const [failedRequest, setFailedRequest] = useState(null)
  const [loading, setLoading] = useState(false)
  const [conversationLoading, setConversationLoading] = useState(false)
  const [historyLoading, setHistoryLoading] = useState(true)
  const [copiedMessageId, setCopiedMessageId] = useState(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [pendingDeleteId, setPendingDeleteId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  const messagesEndRef = useRef(null)
  const submittingRef = useRef(false)

  const isBusy = loading || conversationLoading || deletingId !== null

  useEffect(() => {
    let cancelled = false

    const fetchConversations = async () => {
      try {
        const data = await getConversations()

        if (!cancelled) {
          setConversations(data)
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err))
        }
      } finally {
        if (!cancelled) {
          setHistoryLoading(false)
        }
      }
    }

    fetchConversations()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    })
  }, [activeConversation, loading, conversationLoading])

  const handleNewConversation = () => {
    if (submittingRef.current || isBusy) return

    setActiveConversation(null)
    setMessage("")
    setError("")
    setFailedRequest(null)
    setPendingDeleteId(null)
    setCopiedMessageId(null)
    setDifficulty("Beginner")
    setHistoryOpen(false)
  }

  const handleSelectConversation = async (conversationId) => {
    if (submittingRef.current || isBusy) return

    setConversationLoading(true)
    setError("")
    setFailedRequest(null)
    setPendingDeleteId(null)
    setCopiedMessageId(null)
    setHistoryOpen(false)

    try {
      const data = await getConversation(conversationId)
      setActiveConversation(data)
      setDifficulty(data.difficulty || "Beginner")
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setConversationLoading(false)
    }
  }

  const handleRequestDelete = (conversationId) => {
    if (submittingRef.current || isBusy) return
    setPendingDeleteId((prev) =>
      prev === conversationId ? null : conversationId,
    )
  }

  const handleConfirmDeleteConversation = async (conversationId) => {
    if (submittingRef.current || isBusy) return

    setDeletingId(conversationId)
    setError("")

    try {
      await deleteConversation(conversationId)

      setConversations((previous) =>
        previous.filter((item) => item.id !== conversationId),
      )

      if (failedRequest?.conversationId === conversationId) {
        setFailedRequest(null)
      }

      if (activeConversation?.id === conversationId) {
        setActiveConversation(null)
        setMessage("")
        setCopiedMessageId(null)
        setDifficulty("Beginner")
      }

      setPendingDeleteId(null)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setDeletingId(null)
    }
  }

  const submitPrompt = async ({
    promptText,
    targetDifficulty,
    targetConversationId,
  }) => {
    if (submittingRef.current || isBusy) {
      return
    }

    const trimmedMessage = promptText.trim()

    if (trimmedMessage.length < 3) {
      setError("Please enter at least 3 characters.")
      return
    }

    if (trimmedMessage.length > 2000) {
      setError("Your message cannot exceed 2000 characters.")
      return
    }

    submittingRef.current = true
    setLoading(true)
    setError("")
    setFailedRequest(null)
    setCopiedMessageId(null)

    try {
      let data

      if (targetConversationId) {
        data = await sendConversationMessage(
          targetConversationId,
          trimmedMessage,
        )
      } else {
        data = await createConversation(
          trimmedMessage,
          targetDifficulty,
        )
      }

      setActiveConversation(data)
      setMessage("")
      setFailedRequest(null)

      const updatedConversations = await getConversations()
      setConversations(updatedConversations)
    } catch (err) {
      setError(getErrorMessage(err))

      if (err.response?.status !== 401) {
        setFailedRequest({
          message: trimmedMessage,
          difficulty: targetDifficulty,
          conversationId: targetConversationId ?? null,
        })
      }
    } finally {
      submittingRef.current = false
      setLoading(false)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    await submitPrompt({
      promptText: message,
      targetDifficulty: difficulty,
      targetConversationId: activeConversation?.id ?? null,
    })
  }

  const handleRetry = async () => {
    if (!failedRequest) return

    await submitPrompt({
      promptText: failedRequest.message,
      targetDifficulty: failedRequest.difficulty,
      targetConversationId: failedRequest.conversationId,
    })
  }

  const handlePromptKeyDown = (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault()

      submitPrompt({
        promptText: message,
        targetDifficulty: difficulty,
        targetConversationId: activeConversation?.id ?? null,
      })
    }
  }

  const handleCopy = async (messageId, response) => {
    const responseText = [
      response.topic || "",
      "",
      response.explanation || "",
      "",
      "Key Points:",
      ...(response.key_points || []).map((point) => `- ${point}`),
      "",
      `Difficulty: ${response.difficulty || ""}`,
    ].join("\n")

    try {
      await navigator.clipboard.writeText(responseText)
      setCopiedMessageId(messageId)
    } catch {
      setError("Unable to copy response. Please check clipboard permissions.")
    }
  }

  const messages = activeConversation?.messages || []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <Terminal className="h-4 w-4 text-arcade-accent" />
            <span className="font-mono text-[10px] font-bold tracking-[0.25em] text-arcade-secondary">
              GEMINI CONVERSATION CONSOLE
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Sparkles className="h-6 w-6 text-arcade-accent" />
            <h2 className="text-2xl font-black tracking-tight text-arcade-text-bright">
              AI Playground
            </h2>
          </div>

          <p className="mt-1.5 text-sm text-arcade-text-muted">
            Explore concepts, maintain contextual threads, and iterate at your
            chosen technical depth.
          </p>
        </div>

        {/* Mobile Conversation List Toggle */}
        <Button
          type="button"
          variant="outline"
          onClick={() => setHistoryOpen((prev) => !prev)}
          aria-expanded={historyOpen}
          aria-controls="playground-history-panel"
          className="w-full justify-between lg:hidden"
        >
          <span className="flex items-center gap-2">
            <Clock3 className="h-4 w-4 text-arcade-accent" />
            <span className="font-mono text-xs">
              SAVED SESSIONS ({conversations.length})
            </span>
          </span>
          {historyOpen ? (
            <ChevronUp className="h-4 w-4 text-arcade-accent" />
          ) : (
            <ChevronDown className="h-4 w-4 text-arcade-accent" />
          )}
        </Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside
          id="playground-history-panel"
          className={`${
            historyOpen ? "flex" : "hidden"
          } arcade-panel flex-col rounded-xl border-arcade-accent/25 p-4 lg:flex`}
        >
          <div className="mb-4 flex items-center justify-between border-b border-arcade-border pb-3">
            <div className="flex items-center gap-2">
              <Clock3 className="h-4 w-4 text-arcade-accent" />
              <h2 className="font-mono text-xs font-bold tracking-widest text-arcade-text-bright">
                CONVERSATIONS
              </h2>
            </div>

            <span className="rounded border border-arcade-accent/30 bg-arcade-bg px-2 py-0.5 font-mono text-[10px] text-arcade-secondary">
              {conversations.length}
            </span>
          </div>

          <Button
            type="button"
            onClick={handleNewConversation}
            className="mb-4 w-full"
            disabled={isBusy}
          >
            <Plus className="mr-2 h-4 w-4" />
            New conversation
          </Button>

          <div className="max-h-[520px] space-y-2 overflow-y-auto pr-0.5">
            {historyLoading ? (
              <div className="flex items-center justify-center gap-2 py-6 font-mono text-xs text-arcade-text-muted">
                <Loader2 className="h-4 w-4 animate-spin text-arcade-accent motion-reduce:animate-none" />
                LOADING HISTORY...
              </div>
            ) : conversations.length === 0 ? (
              <p className="py-6 text-center font-mono text-xs text-arcade-text-muted">
                No conversations yet.
              </p>
            ) : (
              conversations.map((conversation) => {
                const isActive = activeConversation?.id === conversation.id
                const isPendingDelete = pendingDeleteId === conversation.id
                const isDeletingThis = deletingId === conversation.id

                return (
                  <div
                    key={conversation.id}
                    className={`rounded-lg border transition ${
                      isActive
                        ? "border-arcade-accent/55 bg-arcade-accent/12"
                        : "border-arcade-border/60 bg-arcade-bg/60 hover:border-arcade-accent/30 hover:bg-arcade-card"
                    }`}
                  >
                    <div className="group flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectConversation(conversation.id)
                        }
                        disabled={isBusy}
                        className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 text-left"
                      >
                        <MessageSquare
                          className={`h-4 w-4 shrink-0 ${
                            isActive
                              ? "text-arcade-accent"
                              : "text-arcade-text-muted group-hover:text-arcade-accent"
                          }`}
                        />

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-arcade-text">
                            {conversation.title}
                          </p>
                          <p className="font-mono text-[9px] uppercase tracking-wider text-arcade-text-muted">
                            {conversation.difficulty}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        title="Delete conversation"
                        aria-label={`Delete ${conversation.title}`}
                        aria-expanded={isPendingDelete}
                        onClick={() => handleRequestDelete(conversation.id)}
                        disabled={isBusy}
                        className="mr-2 rounded p-1.5 text-arcade-text-muted opacity-100 transition hover:bg-red-500/15 hover:text-red-400 focus-visible:opacity-100 sm:opacity-75 sm:group-hover:opacity-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {isPendingDelete && (
                      <div
                        role="region"
                        aria-label={`Confirm deletion of ${conversation.title}`}
                        onKeyDown={(event) => {
                          if (event.key === "Escape" && !isDeletingThis) {
                            setPendingDeleteId(null)
                          }
                        }}
                        className="flex items-center justify-between gap-2 border-t border-red-500/25 bg-red-500/10 px-3 py-2"
                      >
                        <span className="font-mono text-[10px] font-semibold text-red-300">
                          Delete session?
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleConfirmDeleteConversation(conversation.id)
                            }
                            disabled={isDeletingThis}
                            aria-label={`Confirm delete ${conversation.title}`}
                            className="rounded border border-red-500/50 bg-red-500/20 px-2 py-1 font-mono text-[10px] font-bold text-red-200 transition hover:bg-red-500/35 disabled:opacity-50"
                          >
                            {isDeletingThis ? "Deleting..." : "Confirm"}
                          </button>

                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(null)}
                            disabled={isDeletingThis}
                            className="rounded border border-arcade-border bg-arcade-panel px-2 py-1 font-mono text-[10px] text-arcade-text-muted transition hover:border-arcade-accent/40 hover:text-arcade-text disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </aside>

        <section className="arcade-panel flex min-w-0 flex-col rounded-xl border-arcade-accent/25 p-4 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-arcade-border pb-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-arcade-accent/35 bg-arcade-bg">
                <Sparkles className="h-4 w-4 text-arcade-accent" />
              </div>

              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold text-arcade-text-bright">
                  {activeConversation?.title || "New AI Session"}
                </h2>

                <p className="font-mono text-[10px] uppercase tracking-wider text-arcade-secondary">
                  {activeConversation
                    ? `${activeConversation.difficulty} level`
                    : "Ready for prompt input"}
                </p>
              </div>
            </div>

            {activeConversation && (
              <span className="rounded border border-arcade-border bg-arcade-bg px-2.5 py-1 font-mono text-[10px] text-arcade-text-muted">
                {messages.length} MESSAGES
              </span>
            )}
          </div>

          <div className="min-h-[320px] flex-1 space-y-5">
            {conversationLoading ? (
              <div
                role="status"
                aria-live="polite"
                className="flex min-h-[320px] flex-col items-center justify-center gap-3 text-center"
              >
                <Loader2 className="h-7 w-7 animate-spin text-arcade-accent motion-reduce:animate-none" />
                <p className="font-mono text-xs tracking-widest text-arcade-text-muted">
                  LOADING CONVERSATION HISTORY...
                </p>
              </div>
            ) : !activeConversation ? (
              <div className="flex min-h-[320px] flex-col items-center justify-center rounded-xl border border-dashed border-arcade-accent/25 bg-arcade-bg/50 px-4 py-8 text-center">
                <div className="mb-4">
                  <Suspense fallback={<EmptyCoinFallback />}>
                    <FloatingCoin size="lg" />
                  </Suspense>
                </div>

                <span className="mb-2 font-mono text-[10px] font-bold tracking-[0.25em] text-arcade-secondary">
                  INSERT COIN // START SESSION
                </span>

                <h3 className="text-lg font-bold text-arcade-text-bright">
                  What would you like to learn?
                </h3>

                <p className="mt-2 max-w-sm text-sm text-arcade-text-muted">
                  Ask anything about AI, machine learning, programming, or
                  system architecture. Your conversations are saved automatically.
                </p>
              </div>
            ) : messages.length === 0 ? (
              <p className="py-10 text-center text-sm text-arcade-text-muted">
                No messages in this conversation.
              </p>
            ) : (
              messages.map((chatMessage) => (
                <div key={chatMessage.id}>
                  {chatMessage.role === "assistant" ? (
                    <AssistantMessage
                      message={chatMessage}
                      onCopy={handleCopy}
                      copied={copiedMessageId === chatMessage.id}
                    />
                  ) : (
                    <div className="ml-auto max-w-[92%] rounded-xl border border-arcade-accent/35 border-r-2 border-r-arcade-accent bg-arcade-card p-4 shadow-[0_0_16px_rgba(255,107,0,0.06)] sm:max-w-[78%]">
                      <div className="mb-2 flex items-center justify-end gap-2">
                        <span className="font-mono text-[10px] font-bold tracking-[0.18em] text-arcade-secondary">
                          PLAYER // YOU
                        </span>
                        <div className="flex h-6 w-6 items-center justify-center rounded border border-arcade-accent/40 bg-arcade-bg">
                          <User className="h-3.5 w-3.5 text-arcade-accent" />
                        </div>
                      </div>

                      <p className="whitespace-pre-wrap text-sm leading-7 text-arcade-text">
                        {chatMessage.content}
                      </p>
                    </div>
                  )}
                </div>
              ))
            )}

            {loading && (
              <div
                role="status"
                aria-live="polite"
                className="arcade-panel flex items-center gap-3 rounded-xl border-arcade-accent/35 bg-arcade-accent/5 p-4 text-sm text-arcade-secondary"
              >
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-arcade-accent motion-reduce:animate-none" />
                <div>
                  <p className="font-mono text-xs font-bold tracking-wider text-arcade-accent">
                    AI CORE PROCESSING...
                  </p>
                  <p className="text-xs text-arcade-text-muted">
                    Generating structured explanation and key points
                  </p>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {error && (
            <div
              role="alert"
              className="my-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-500/35 bg-red-500/10 p-3 text-sm text-red-300"
            >
              <div className="flex min-w-0 flex-1 items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <p className="break-words">{error}</p>
              </div>

              <div className="flex items-center gap-2">
                {failedRequest && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleRetry}
                    disabled={isBusy}
                  >
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                    Retry
                  </Button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setError("")
                    setFailedRequest(null)
                  }}
                  aria-label="Dismiss error"
                  className="rounded p-1 text-red-300/80 transition hover:bg-red-500/20 hover:text-red-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="mt-6 space-y-4 border-t border-arcade-border pt-5"
          >
            {!activeConversation && (
              <div className="space-y-2">
                <label
                  htmlFor="playground-difficulty"
                  className="block font-mono text-xs font-semibold uppercase tracking-wider text-arcade-text"
                >
                  Explanation difficulty
                </label>

                <select
                  id="playground-difficulty"
                  value={difficulty}
                  onChange={(event) => setDifficulty(event.target.value)}
                  disabled={isBusy}
                  className="w-full rounded-lg border border-arcade-border bg-arcade-bg px-3 py-2.5 text-sm text-arcade-text outline-none transition focus:border-arcade-accent"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
            )}

            <div className="space-y-2">
              <label
                htmlFor="playground-prompt"
                className="block font-mono text-xs font-semibold uppercase tracking-wider text-arcade-text"
              >
                Your message
              </label>

              <textarea
                id="playground-prompt"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                onKeyDown={handlePromptKeyDown}
                placeholder="Ask a question or continue your conversation..."
                rows={4}
                maxLength={2000}
                disabled={isBusy}
                className="w-full resize-y rounded-lg border border-arcade-border bg-arcade-bg px-3 py-3 text-sm text-arcade-text-bright outline-none transition placeholder:text-arcade-text-muted/60 focus:border-arcade-accent disabled:opacity-60"
              />

              <div className="flex flex-wrap justify-between gap-2">
                <span className="font-mono text-[11px] text-arcade-text-muted">
                  Min 3 chars · Enter to send · Shift+Enter for new line
                </span>

                <span className="font-mono text-[11px] text-arcade-secondary">
                  {message.length}/2000
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button
                type="submit"
                disabled={isBusy || message.trim().length < 3}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin motion-reduce:animate-none" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    {activeConversation
                      ? "Send message"
                      : "Start conversation"}
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={handleNewConversation}
                disabled={isBusy}
              >
                <Plus className="mr-2 h-4 w-4" />
                New chat
              </Button>
            </div>
          </form>
        </section>
      </div>
    </div>
  )
}
