import { Suspense, lazy, useEffect, useRef, useState } from "react"
import {
  AlertCircle,
  BookOpen,
  Bot,
  Check,
  Copy,
  Database,
  FileText,
  Layers,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Terminal,
  Trash2,
  User,
  X,
} from "lucide-react"
import ReactMarkdown from "react-markdown"
import { Link } from "react-router-dom"
import remarkGfm from "remark-gfm"

import { Button } from "../../components/ui/button"
import { buttonVariants } from "../../components/ui/button-variants"
import { getDocuments } from "../knowledge-base/knowledgeBaseService"
import { askRagQuestion } from "./ragService"

const FloatingCoin = lazy(() => import("../../components/3d/FloatingCoin"))

function EmptyCoinFallback() {
  return (
    <div className="flex h-16 w-16 items-center justify-center rounded-full border border-arcade-accent/35 bg-arcade-accent/10">
      <MessageSquare className="h-7 w-7 text-arcade-accent" />
    </div>
  )
}

function getRagErrorMessage(err) {
  const status = err.response?.status

  if (status === 401) {
    return "Your dashboard session has expired. Please log in again."
  }
  if (status === 422) {
    return "Please enter a question between 3 and 2000 characters and a chunk limit between 1 and 10."
  }
  if (status === 429) {
    return "Rate limit reached (5 RAG requests per minute). Please wait briefly before retrying."
  }

  return (
    err.response?.data?.detail ||
    "RAG question processing failed. Please try again."
  )
}

function formatScorePercent(score) {
  const numeric = Number(score)
  if (!Number.isFinite(numeric)) return "--"
  return `${Math.round(Math.min(Math.max(numeric, 0), 1) * 100)}%`
}

export default function RAGChat() {
  const [question, setQuestion] = useState("")
  const [limit, setLimit] = useState(5)
  const [messages, setMessages] = useState([])

  const [kbTotalDocs, setKbTotalDocs] = useState(null)
  const [kbChecking, setKbChecking] = useState(true)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [failedRequest, setFailedRequest] = useState(null)
  const [copiedId, setCopiedId] = useState(null)

  const messagesEndRef = useRef(null)
  const submittingRef = useRef(false)

  useEffect(() => {
    let active = true

    const checkKnowledgeBase = async () => {
      try {
        const data = await getDocuments({ skip: 0, limit: 1 })
        if (active) {
          setKbTotalDocs(data.total_documents ?? 0)
        }
      } catch {
        if (active) {
          setKbTotalDocs(null)
        }
      } finally {
        if (active) {
          setKbChecking(false)
        }
      }
    }

    checkKnowledgeBase()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    })
  }, [messages, loading])

  const submitQuestion = async ({ promptText, chunkLimit }) => {
    if (submittingRef.current || loading) return

    const trimmed = promptText.trim()
    if (trimmed.length < 3) {
      setError("Please enter at least 3 characters.")
      return
    }
    if (trimmed.length > 2000) {
      setError("Question cannot exceed 2000 characters.")
      return
    }

    const safeLimit = Math.min(Math.max(Number(chunkLimit) || 5, 1), 10)

    submittingRef.current = true
    setLoading(true)
    setError("")
    setFailedRequest(null)

    try {
      const response = await askRagQuestion({
        question: trimmed,
        limit: safeLimit,
      })

      const entryId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

      setMessages((previous) => [
        ...previous,
        {
          id: `${entryId}-user`,
          role: "user",
          content: response.question || trimmed,
          limit: safeLimit,
        },
        {
          id: `${entryId}-assistant`,
          role: "assistant",
          content: response.answer,
          sources: response.sources || [],
          limit: safeLimit,
        },
      ])

      setQuestion("")
      setFailedRequest(null)
    } catch (err) {
      setError(getRagErrorMessage(err))
      if (err.response?.status !== 401) {
        setFailedRequest({
          question: trimmed,
          limit: safeLimit,
        })
      }
    } finally {
      submittingRef.current = false
      setLoading(false)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    await submitQuestion({ promptText: question, chunkLimit: limit })
  }

  const handleRetry = async () => {
    if (!failedRequest) return
    await submitQuestion({
      promptText: failedRequest.question,
      chunkLimit: failedRequest.limit,
    })
  }

  const handleKeyDown = (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault()
      submitQuestion({ promptText: question, chunkLimit: limit })
    }
  }

  const handleCopyAnswer = async (entry) => {
    const sourcesText =
      entry.sources?.length > 0
        ? [
            "",
            "Retrieved Sources:",
            ...entry.sources.map(
              (src) =>
                `- ${src.document_name} (Chunk #${src.chunk_index}, Relevance: ${formatScorePercent(src.score)})`,
            ),
          ].join("\n")
        : ""

    try {
      await navigator.clipboard.writeText(`${entry.content}${sourcesText}`)
      setCopiedId(entry.id)
      setTimeout(() => {
        setCopiedId((current) => (current === entry.id ? null : current))
      }, 1800)
    } catch {
      setError("Unable to copy answer. Please check clipboard permissions.")
    }
  }

  const handleClearSession = () => {
    if (submittingRef.current || loading) return
    setMessages([])
    setError("")
    setFailedRequest(null)
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <Terminal className="h-4 w-4 text-arcade-accent" />
            <span className="font-mono text-[10px] font-bold tracking-[0.25em] text-arcade-secondary">
              QDRANT + GEMINI // RETRIEVAL PIPELINE
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <MessageSquare className="h-6 w-6 text-arcade-accent" />
            <h2 className="text-2xl font-black tracking-tight text-arcade-text-bright">
              RAG Chat
            </h2>
          </div>

          <p className="mt-1.5 text-sm text-arcade-text-muted">
            Ask questions grounded in your uploaded Knowledge Base documents and
            inspect retrieved source chunks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg border border-arcade-border bg-arcade-panel px-3 py-1.5 font-mono text-[11px] text-arcade-text-muted">
            INDEXED DOCS:{" "}
            <strong className="text-arcade-secondary">
              {kbChecking ? "..." : (kbTotalDocs ?? "--")}
            </strong>
          </span>

          {messages.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClearSession}
              disabled={loading}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              Clear chat
            </Button>
          )}
        </div>
      </div>

      {/* Empty Knowledge Base Guidance */}
      {!kbChecking && kbTotalDocs === 0 && (
        <div className="arcade-panel flex flex-wrap items-center justify-between gap-4 rounded-xl border-arcade-secondary/40 bg-arcade-secondary/5 px-5 py-4">
          <div className="flex items-start gap-3">
            <Database className="mt-0.5 h-5 w-5 shrink-0 text-arcade-secondary" />
            <div>
              <p className="font-mono text-xs font-bold tracking-wider text-arcade-secondary">
                KNOWLEDGE BASE IS EMPTY
              </p>
              <p className="mt-1 text-xs text-arcade-text-muted">
                No PDF or TXT documents are currently indexed in Qdrant. Upload
                at least one document so RAG retrieval can ground answers with
                source citations.
              </p>
            </div>
          </div>

          <Link
            to="/knowledge-base"
            className={buttonVariants({ variant: "default", size: "sm" })}
          >
            <Database className="mr-1.5 h-3.5 w-3.5" />
            Go to Knowledge Base
          </Link>
        </div>
      )}

      {/* Main RAG Console */}
      <section className="arcade-panel flex min-w-0 flex-col rounded-xl border-arcade-accent/25 p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-arcade-border pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-arcade-accent/35 bg-arcade-bg">
              <BookOpen className="h-4 w-4 text-arcade-accent" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-arcade-text-bright">
                Document Q&amp;A Session
              </h3>
              <p className="font-mono text-[10px] tracking-wider text-arcade-secondary">
                TOP-{limit} SEMANTIC RETRIEVAL · RATE LIMIT 5/MIN
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-arcade-border bg-arcade-bg px-3 py-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-arcade-accent" />
            <label
              htmlFor="rag-chunk-limit"
              className="font-mono text-[10px] uppercase tracking-wider text-arcade-text-muted"
            >
              Sources:
            </label>
            <select
              id="rag-chunk-limit"
              value={limit}
              onChange={(event) => setLimit(Number(event.target.value))}
              disabled={loading}
              className="bg-transparent font-mono text-xs font-bold text-arcade-secondary outline-none"
            >
              {Array.from({ length: 10 }, (_, idx) => idx + 1).map((val) => (
                <option
                  key={val}
                  value={val}
                  className="bg-arcade-panel text-arcade-text"
                >
                  {val}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Message History */}
        <div className="min-h-[340px] flex-1 space-y-5">
          {messages.length === 0 ? (
            <div className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-dashed border-arcade-accent/25 bg-arcade-bg/50 px-4 py-8 text-center">
              <div className="mb-4">
                <Suspense fallback={<EmptyCoinFallback />}>
                  <FloatingCoin size="lg" />
                </Suspense>
              </div>

              <span className="mb-2 font-mono text-[10px] font-bold tracking-[0.25em] text-arcade-secondary">
                INSERT COIN // QUERY KNOWLEDGE BASE
              </span>

              <h3 className="text-lg font-bold text-arcade-text-bright">
                Ask about your uploaded documents
              </h3>

              <p className="mt-2 max-w-md text-sm text-arcade-text-muted">
                Queries embed into 384-dim vectors, match relevant chunks in
                Qdrant, and return grounded Gemini responses with source scores.
              </p>
            </div>
          ) : (
            messages.map((entry) =>
              entry.role === "user" ? (
                <div
                  key={entry.id}
                  className="ml-auto max-w-[92%] rounded-xl border border-arcade-accent/35 border-r-2 border-r-arcade-accent bg-arcade-card p-4 sm:max-w-[78%]"
                >
                  <div className="mb-2 flex items-center justify-end gap-2">
                    <span className="font-mono text-[10px] font-bold tracking-[0.18em] text-arcade-secondary">
                      PLAYER // QUESTION (TOP-{entry.limit})
                    </span>
                    <div className="flex h-6 w-6 items-center justify-center rounded border border-arcade-accent/40 bg-arcade-bg">
                      <User className="h-3.5 w-3.5 text-arcade-accent" />
                    </div>
                  </div>

                  <p className="whitespace-pre-wrap text-sm leading-7 text-arcade-text">
                    {entry.content}
                  </p>
                </div>
              ) : (
                <article
                  key={entry.id}
                  className="arcade-panel mr-auto w-full space-y-4 rounded-xl border-arcade-accent/30 border-l-2 border-l-arcade-accent p-5 sm:max-w-[94%]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-arcade-border pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-7 w-7 items-center justify-center rounded-md border border-arcade-accent/35 bg-arcade-bg">
                        <Bot className="h-4 w-4 text-arcade-accent" />
                      </div>
                      <div>
                        <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-arcade-accent">
                          RAG CORE // GROUNDED ANSWER
                        </p>
                        <p className="text-xs text-arcade-text-muted">
                          {entry.sources?.length || 0} retrieved source chunks
                        </p>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopyAnswer(entry)}
                    >
                      {copiedId === entry.id ? (
                        <>
                          <Check className="mr-1.5 h-3.5 w-3.5 text-green-400" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="mr-1.5 h-3.5 w-3.5" />
                          Copy answer
                        </>
                      )}
                    </Button>
                  </div>

                  <div className="arcade-markdown max-w-none">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {entry.content || ""}
                    </ReactMarkdown>
                  </div>

                  {/* Retrieved Source Cards */}
                  <div className="border-t border-arcade-border pt-4">
                    <h4 className="mb-3 flex items-center gap-2 font-mono text-[10px] font-bold tracking-widest text-arcade-secondary">
                      <Layers className="h-3.5 w-3.5 text-arcade-accent" />
                      RETRIEVED SOURCES ({entry.sources?.length || 0})
                    </h4>

                    {entry.sources?.length > 0 ? (
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        {entry.sources.map((src, idx) => {
                          const scorePct = Math.round(
                            Math.min(Math.max(Number(src.score) || 0, 0), 1) *
                              100,
                          )

                          return (
                            <div
                              key={`${src.document_name}-${src.chunk_index}-${idx}`}
                              className="arcade-card rounded-lg p-3"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-2">
                                  <FileText className="h-4 w-4 shrink-0 text-arcade-accent" />
                                  <span className="truncate text-xs font-semibold text-arcade-text-bright">
                                    {src.document_name}
                                  </span>
                                </div>

                                <span className="shrink-0 rounded border border-arcade-accent/35 bg-arcade-accent/10 px-2 py-0.5 font-mono text-[10px] font-bold text-arcade-secondary">
                                  {formatScorePercent(src.score)}
                                </span>
                              </div>

                              <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-arcade-text-muted">
                                <span>CHUNK #{src.chunk_index}</span>
                                <span>
                                  SIMILARITY: {Number(src.score).toFixed(4)}
                                </span>
                              </div>

                              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-arcade-border">
                                <div
                                  className="h-full bg-arcade-accent"
                                  style={{ width: `${scorePct}%` }}
                                />
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      <p className="rounded-lg border border-dashed border-arcade-border bg-arcade-bg/60 px-3 py-2.5 text-xs text-arcade-text-muted">
                        No matching chunks met the semantic similarity threshold
                        in the Knowledge Base.
                      </p>
                    )}
                  </div>
                </article>
              ),
            )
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
                  RAG PIPELINE EXECUTING...
                </p>
                <p className="text-xs text-arcade-text-muted">
                  Embedding query, searching Qdrant, and synthesizing answer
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
                  disabled={loading}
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

        {/* Question Composer */}
        <form
          onSubmit={handleSubmit}
          className="mt-6 space-y-4 border-t border-arcade-border pt-5"
        >
          <div className="space-y-2">
            <label
              htmlFor="rag-question-input"
              className="block font-mono text-xs font-semibold uppercase tracking-wider text-arcade-text"
            >
              Ask your Knowledge Base
            </label>

            <textarea
              id="rag-question-input"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question grounded in your uploaded PDF or TXT documents..."
              rows={3}
              maxLength={2000}
              disabled={loading}
              className="w-full resize-y rounded-lg border border-arcade-border bg-arcade-bg px-3 py-3 text-sm text-arcade-text-bright outline-none transition placeholder:text-arcade-text-muted/60 focus:border-arcade-accent disabled:opacity-60"
            />

            <div className="flex flex-wrap justify-between gap-2">
              <span className="font-mono text-[11px] text-arcade-text-muted">
                Min 3 chars · Enter to send · Shift+Enter for new line
              </span>
              <span className="font-mono text-[11px] text-arcade-secondary">
                {question.length}/2000
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="submit"
              disabled={loading || question.trim().length < 3}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin motion-reduce:animate-none" />
                  Retrieving &amp; Generating...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Ask Knowledge Base
                </>
              )}
            </Button>

            <Link
              to="/knowledge-base"
              className={buttonVariants({ variant: "outline", size: "default" })}
            >
              <Database className="mr-2 h-4 w-4" />
              Manage Documents
            </Link>
          </div>
        </form>
      </section>
    </div>
  )
}
