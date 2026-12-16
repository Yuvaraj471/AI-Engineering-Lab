import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react"
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Database,
  FileText,
  Layers,
  Loader2,
  RefreshCw,
  Search,
  Terminal,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react"

import { Button } from "../../components/ui/button"
import {
  deleteDocument,
  getDocuments,
  uploadDocument,
} from "./knowledgeBaseService"

const FloatingCoin = lazy(() => import("../../components/3d/FloatingCoin"))

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024
const ALLOWED_EXTENSIONS = [".pdf", ".txt"]
const PAGE_LIMIT = 20

function CoinFallback() {
  return (
    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-arcade-accent/35 bg-arcade-accent/10">
      <Database className="h-6 w-6 text-arcade-accent" />
    </div>
  )
}

function getFileExtension(filename = "") {
  const index = filename.lastIndexOf(".")
  return index >= 0 ? filename.slice(index).toLowerCase() : ""
}

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B"
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function getKnowledgeBaseError(err, fallback) {
  const status = err.response?.status

  if (status === 401) {
    return "Your dashboard session has expired. Please log in again."
  }
  if (status === 413) {
    return "Document exceeds the 10 MB upload limit."
  }
  if (status === 415) {
    return "Only PDF and TXT documents are supported."
  }
  if (status === 429) {
    return "Upload rate limit reached (5 requests/minute). Please wait and retry."
  }

  return err.response?.data?.detail || fallback
}

export default function KnowledgeBase() {
  const [documents, setDocuments] = useState([])
  const [totalDocuments, setTotalDocuments] = useState(0)
  const [skip, setSkip] = useState(0)
  const [hasNext, setHasNext] = useState(false)
  const [hasPrevious, setHasPrevious] = useState(false)

  const [listLoading, setListLoading] = useState(true)
  const [listError, setListError] = useState("")
  const [searchTerm, setSearchTerm] = useState("")

  const [selectedFile, setSelectedFile] = useState(null)
  const [targetDocumentId, setTargetDocumentId] = useState("")
  const [dragActive, setDragActive] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadError, setUploadError] = useState("")
  const [uploadSuccess, setUploadSuccess] = useState(null)

  const [pendingDeleteId, setPendingDeleteId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [deleteSuccess, setDeleteSuccess] = useState("")
  const [copiedId, setCopiedId] = useState(null)

  const fileInputRef = useRef(null)
  const uploadingRef = useRef(false)

  const fetchDocuments = useCallback(async (offset = 0) => {
    setListLoading(true)
    setListError("")

    try {
      const data = await getDocuments({ skip: offset, limit: PAGE_LIMIT })
      setDocuments(data.documents || [])
      setTotalDocuments(data.total_documents ?? 0)
      setSkip(data.skip ?? offset)
      setHasNext(Boolean(data.has_next))
      setHasPrevious(Boolean(data.has_previous))
    } catch (err) {
      setListError(
        getKnowledgeBaseError(err, "Unable to load documents from Qdrant."),
      )
    } finally {
      setListLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    const loadInitialDocuments = async () => {
      try {
        const data = await getDocuments({ skip: 0, limit: PAGE_LIMIT })
        if (!active) return
        setDocuments(data.documents || [])
        setTotalDocuments(data.total_documents ?? 0)
        setSkip(data.skip ?? 0)
        setHasNext(Boolean(data.has_next))
        setHasPrevious(Boolean(data.has_previous))
        setListError("")
      } catch (err) {
        if (!active) return
        setListError(
          getKnowledgeBaseError(err, "Unable to load documents from Qdrant."),
        )
      } finally {
        if (active) {
          setListLoading(false)
        }
      }
    }

    loadInitialDocuments()

    return () => {
      active = false
    }
  }, [])

  const validateAndSelectFile = (file) => {
    setUploadError("")
    setUploadSuccess(null)

    if (!file) return

    const extension = getFileExtension(file.name)
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      setSelectedFile(null)
      setUploadError("Unsupported format. Please choose a .pdf or .txt file.")
      return
    }

    if (file.size === 0) {
      setSelectedFile(null)
      setUploadError("Selected file is empty.")
      return
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setSelectedFile(null)
      setUploadError("File exceeds the 10 MB maximum upload limit.")
      return
    }

    setSelectedFile(file)
  }

  const handleFileChange = (event) => {
    const file = event.target.files?.[0]
    validateAndSelectFile(file)
  }

  const handleDrop = (event) => {
    event.preventDefault()
    event.stopPropagation()
    setDragActive(false)

    if (uploading) return
    const file = event.dataTransfer?.files?.[0]
    validateAndSelectFile(file)
  }

  const handleUpload = async (event) => {
    event.preventDefault()

    if (uploadingRef.current || uploading || !selectedFile) return

    uploadingRef.current = true
    setUploading(true)
    setUploadProgress(0)
    setUploadError("")
    setUploadSuccess(null)
    setDeleteSuccess("")

    try {
      const result = await uploadDocument(selectedFile, {
        documentId: targetDocumentId || undefined,
        onUploadProgress: (percent) => setUploadProgress(percent),
      })

      setUploadProgress(100)
      setUploadSuccess(result)
      setSelectedFile(null)
      setTargetDocumentId("")
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }

      await fetchDocuments(0)
    } catch (err) {
      setUploadError(
        getKnowledgeBaseError(err, "Document upload and ingestion failed."),
      )
    } finally {
      uploadingRef.current = false
      setUploading(false)
    }
  }

  const handleConfirmDelete = async (documentItem) => {
    if (deletingId) return

    setDeletingId(documentItem.document_id)
    setListError("")
    setDeleteSuccess("")

    try {
      const result = await deleteDocument(documentItem.document_id)
      setPendingDeleteId(null)
      setDeleteSuccess(
        `Removed "${documentItem.document_name}" (${result.deleted_vectors} vector chunks deleted).`,
      )

      const nextSkip =
        documents.length === 1 && skip > 0 ? Math.max(0, skip - PAGE_LIMIT) : skip
      await fetchDocuments(nextSkip)
    } catch (err) {
      setListError(
        getKnowledgeBaseError(err, "Failed to delete document vectors."),
      )
    } finally {
      setDeletingId(null)
    }
  }

  const handleCopyText = async (key, value) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedId(key)
      setTimeout(() => {
        setCopiedId((current) => (current === key ? null : current))
      }, 1800)
    } catch {
      setListError("Unable to copy to clipboard. Check browser permissions.")
    }
  }

  const normalizedSearch = searchTerm.trim().toLowerCase()
  const filteredDocuments = normalizedSearch
    ? documents.filter(
        (doc) =>
          doc.document_name.toLowerCase().includes(normalizedSearch) ||
          doc.document_id.toLowerCase().includes(normalizedSearch),
      )
    : documents

  const totalLoadedChunks = documents.reduce(
    (sum, item) => sum + Number(item.chunk_count || 0),
    0,
  )

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <Terminal className="h-4 w-4 text-arcade-accent" />
            <span className="font-mono text-[10px] font-bold tracking-[0.25em] text-arcade-secondary">
              QDRANT VECTOR STORAGE // INGESTION BAY
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Database className="h-6 w-6 text-arcade-accent" />
            <h2 className="text-2xl font-black tracking-tight text-arcade-text-bright">
              Knowledge Base
            </h2>
          </div>

          <p className="mt-1.5 text-sm text-arcade-text-muted">
            Upload PDF or TXT documents to chunk, embed, and index vectors for
            Retrieval-Augmented Generation.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => fetchDocuments(skip)}
          disabled={listLoading || uploading}
        >
          <RefreshCw
            className={`mr-2 h-4 w-4 ${
              listLoading ? "animate-spin motion-reduce:animate-none" : ""
            }`}
          />
          Refresh index
        </Button>
      </div>

      {/* Telemetry Summary Cards */}
      <div className="arcade-perspective grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="arcade-card arcade-card-interactive rounded-xl p-4">
          <p className="font-mono text-[10px] tracking-widest text-arcade-text-muted">
            INDEXED DOCUMENTS
          </p>
          <p className="mt-3 font-mono text-2xl font-black text-arcade-text">
            {listLoading ? "--" : totalDocuments}
          </p>
          <p className="mt-1 text-xs text-arcade-text-muted">
            Unique document IDs in Qdrant
          </p>
        </div>

        <div className="arcade-card arcade-card-interactive rounded-xl p-4">
          <p className="font-mono text-[10px] tracking-widest text-arcade-text-muted">
            PAGE CHUNKS
          </p>
          <p className="mt-3 font-mono text-2xl font-black text-arcade-secondary">
            {listLoading ? "--" : totalLoadedChunks}
          </p>
          <p className="mt-1 text-xs text-arcade-text-muted">
            Vector chunks on current page
          </p>
        </div>

        <div className="arcade-card arcade-card-interactive rounded-xl p-4">
          <p className="font-mono text-[10px] tracking-widest text-arcade-text-muted">
            ALLOWED FORMATS
          </p>
          <p className="mt-3 font-mono text-2xl font-black text-arcade-accent">
            PDF · TXT
          </p>
          <p className="mt-1 text-xs text-arcade-text-muted">
            Extracted & split automatically
          </p>
        </div>

        <div className="arcade-card arcade-card-interactive rounded-xl p-4">
          <p className="font-mono text-[10px] tracking-widest text-arcade-text-muted">
            MAX FILE SIZE
          </p>
          <p className="mt-3 font-mono text-2xl font-black text-arcade-text">
            10 MB
          </p>
          <p className="mt-1 text-xs text-arcade-text-muted">
            Rate limit: 5 uploads / min
          </p>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        {/* Upload Form Panel */}
        <section className="arcade-panel h-fit rounded-xl border-arcade-accent/25 p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between border-b border-arcade-border pb-3">
            <div>
              <h3 className="font-mono text-sm font-bold tracking-wider text-arcade-text-bright">
                UPLOAD DOCUMENT
              </h3>
              <p className="mt-1 text-xs text-arcade-text-muted">
                Ingest a new file or update an existing ID
              </p>
            </div>
            <UploadCloud className="h-5 w-5 text-arcade-accent" />
          </div>

          <form onSubmit={handleUpload} className="space-y-4">
            {/* Drag & Drop Zone */}
            <div
              onDragOver={(event) => {
                event.preventDefault()
                if (!uploading) setDragActive(true)
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`rounded-xl border-2 border-dashed p-5 text-center transition ${
                dragActive
                  ? "border-arcade-accent bg-arcade-accent/10"
                  : "border-arcade-border bg-arcade-bg/70 hover:border-arcade-accent/50"
              }`}
            >
              <UploadCloud className="mx-auto h-8 w-8 text-arcade-accent" />

              <p className="mt-3 text-sm font-medium text-arcade-text">
                {selectedFile
                  ? selectedFile.name
                  : "Drop a PDF or TXT file here"}
              </p>

              <p className="mt-1 font-mono text-[11px] text-arcade-text-muted">
                {selectedFile
                  ? `${formatFileSize(selectedFile.size)} ready for ingestion`
                  : "Maximum 10 MB · UTF-8 TXT or extractable PDF"}
              </p>

              <input
                ref={fileInputRef}
                id="kb-file-input"
                type="file"
                accept=".pdf,.txt,application/pdf,text/plain"
                onChange={handleFileChange}
                disabled={uploading}
                className="sr-only"
              />

              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Choose file
                </Button>

                {selectedFile && !uploading && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedFile(null)
                      setUploadError("")
                      if (fileInputRef.current) fileInputRef.current.value = ""
                    }}
                  >
                    Clear
                  </Button>
                )}
              </div>
            </div>

            {/* Optional Document Update Target */}
            {documents.length > 0 && (
              <div className="space-y-1.5">
                <label
                  htmlFor="kb-target-doc"
                  className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-arcade-text"
                >
                  Ingestion target
                </label>

                <select
                  id="kb-target-doc"
                  value={targetDocumentId}
                  onChange={(event) => setTargetDocumentId(event.target.value)}
                  disabled={uploading}
                  className="w-full rounded-lg border border-arcade-border bg-arcade-bg px-3 py-2 text-xs text-arcade-text outline-none focus:border-arcade-accent"
                >
                  <option value="">Create new document ID</option>
                  {documents.map((doc) => (
                    <option key={doc.document_id} value={doc.document_id}>
                      Update: {doc.document_name} ({doc.chunk_count} chunks)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Upload Progress Bar */}
            {uploading && (
              <div
                role="status"
                aria-live="polite"
                className="space-y-2 rounded-lg border border-arcade-accent/35 bg-arcade-bg p-3"
              >
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="text-arcade-accent">
                    {uploadProgress < 100
                      ? "UPLOADING DOCUMENT..."
                      : "CHUNKING & INDEXING VECTORS..."}
                  </span>
                  <span className="text-arcade-secondary">
                    {uploadProgress}%
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-arcade-border">
                  <div
                    className="h-full bg-arcade-accent transition-all duration-300 motion-reduce:transition-none"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {uploadError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <p className="flex-1 break-words">{uploadError}</p>
                <button
                  type="button"
                  onClick={() => setUploadError("")}
                  aria-label="Dismiss upload error"
                  className="rounded p-0.5 hover:bg-red-500/20"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {uploadSuccess && (
              <div
                role="status"
                className="space-y-2 rounded-lg border border-green-500/35 bg-green-500/10 p-3 text-xs text-green-300"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="h-4 w-4 text-green-400" />
                    <span>Ingested: {uploadSuccess.document_name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setUploadSuccess(null)}
                    aria-label="Dismiss upload notice"
                    className="rounded p-0.5 hover:bg-green-500/20"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 font-mono text-[10px] text-green-200/90">
                  <span>CHUNKS: {uploadSuccess.total_chunks}</span>
                  <span>VECTORS: {uploadSuccess.stored_vectors}</span>
                </div>
              </div>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={!selectedFile || uploading}
            >
              {uploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin motion-reduce:animate-none" />
                  Ingesting Document...
                </>
              ) : (
                <>
                  <UploadCloud className="mr-2 h-4 w-4" />
                  {targetDocumentId
                    ? "Update Document Vectors"
                    : "Upload & Index Document"}
                </>
              )}
            </Button>
          </form>
        </section>

        {/* Documents Directory Panel */}
        <section className="arcade-panel flex min-w-0 flex-col rounded-xl border-arcade-accent/25 p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-arcade-border pb-4">
            <div>
              <h3 className="font-mono text-sm font-bold tracking-wider text-arcade-text-bright">
                INDEXED DOCUMENTS
              </h3>
              <p className="mt-1 text-xs text-arcade-text-muted">
                Documents currently stored in Qdrant vector collection
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-arcade-border bg-arcade-bg px-3 py-1.5">
              <Search className="h-3.5 w-3.5 text-arcade-text-muted" />
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Filter by name or ID..."
                aria-label="Filter indexed documents"
                className="w-40 bg-transparent text-xs text-arcade-text outline-none placeholder:text-arcade-text-muted/60 sm:w-52"
              />
            </div>
          </div>

          {deleteSuccess && (
            <div
              role="status"
              className="mb-4 flex items-center justify-between gap-2 rounded-lg border border-green-500/35 bg-green-500/10 px-3 py-2.5 text-xs text-green-300"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-green-400" />
                <span>{deleteSuccess}</span>
              </div>
              <button
                type="button"
                onClick={() => setDeleteSuccess("")}
                aria-label="Dismiss delete confirmation"
                className="rounded p-0.5 hover:bg-green-500/20"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {listError && (
            <div
              role="alert"
              className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-300"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                <span>{listError}</span>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => fetchDocuments(skip)}
              >
                Retry
              </Button>
            </div>
          )}

          <div className="flex-1">
            {listLoading ? (
              <div
                role="status"
                aria-live="polite"
                className="flex min-h-[280px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-arcade-accent/25 bg-arcade-bg/50"
              >
                <Loader2 className="h-7 w-7 animate-spin text-arcade-accent motion-reduce:animate-none" />
                <p className="font-mono text-xs tracking-widest text-arcade-text-muted">
                  SCANNING QDRANT COLLECTION...
                </p>
              </div>
            ) : documents.length === 0 ? (
              <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-dashed border-arcade-accent/25 bg-arcade-bg/50 px-4 py-8 text-center">
                <div className="mb-4">
                  <Suspense fallback={<CoinFallback />}>
                    <FloatingCoin size="md" />
                  </Suspense>
                </div>

                <p className="font-mono text-xs font-bold tracking-[0.2em] text-arcade-secondary">
                  NO DOCUMENTS INDEXED
                </p>
                <p className="mt-2 max-w-sm text-xs text-arcade-text-muted">
                  Upload a PDF or TXT file on the left to create vector chunks
                  for RAG Chat and Evaluation.
                </p>
              </div>
            ) : filteredDocuments.length === 0 ? (
              <div className="flex min-h-[200px] flex-col items-center justify-center rounded-xl border border-dashed border-arcade-border bg-arcade-bg/50 p-6 text-center">
                <p className="font-mono text-xs text-arcade-text">
                  NO MATCHING DOCUMENTS
                </p>
                <p className="mt-1 text-xs text-arcade-text-muted">
                  No documents on this page match &quot;{searchTerm}&quot;.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredDocuments.map((doc) => {
                  const isPendingDelete = pendingDeleteId === doc.document_id
                  const isDeleting = deletingId === doc.document_id

                  return (
                    <article
                      key={doc.document_id}
                      className="arcade-card rounded-xl p-4 transition hover:border-arcade-accent/45"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-arcade-accent/30 bg-arcade-bg">
                            <FileText className="h-4 w-4 text-arcade-accent" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <h4 className="truncate text-sm font-bold text-arcade-text-bright">
                              {doc.document_name}
                            </h4>

                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1 rounded border border-arcade-accent/30 bg-arcade-accent/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-arcade-secondary">
                                <Layers className="h-3 w-3 text-arcade-accent" />
                                {doc.chunk_count} CHUNKS
                              </span>

                              <span className="font-mono text-[10px] text-arcade-text-muted">
                                ID: {doc.document_id.slice(0, 8)}...
                              </span>

                              {doc.document_hash && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopyText(
                                      `hash-${doc.document_id}`,
                                      doc.document_hash,
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded border border-arcade-border bg-arcade-bg px-2 py-0.5 font-mono text-[10px] text-arcade-text-muted transition hover:border-arcade-accent/40 hover:text-arcade-text"
                                  title="Copy document SHA-256 hash"
                                >
                                  {copiedId === `hash-${doc.document_id}` ? (
                                    <>
                                      <Check className="h-3 w-3 text-green-400" />
                                      HASH COPIED
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3 w-3" />
                                      SHA256: {doc.document_hash.slice(0, 10)}
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setPendingDeleteId((prev) =>
                              prev === doc.document_id ? null : doc.document_id,
                            )
                          }
                          disabled={isDeleting || uploading}
                          aria-label={`Delete ${doc.document_name}`}
                          aria-expanded={isPendingDelete}
                          className="hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-300"
                        >
                          <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                          Delete
                        </Button>
                      </div>

                      {isPendingDelete && (
                        <div
                          role="region"
                          aria-label={`Confirm deletion of ${doc.document_name}`}
                          onKeyDown={(event) => {
                            if (event.key === "Escape" && !isDeleting) {
                              setPendingDeleteId(null)
                            }
                          }}
                          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2"
                        >
                          <span className="font-mono text-[11px] text-red-200">
                            Remove all {doc.chunk_count} vector chunks from
                            Qdrant?
                          </span>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleConfirmDelete(doc)}
                              disabled={isDeleting}
                              aria-label={`Confirm delete ${doc.document_name}`}
                              className="rounded border border-red-500/60 bg-red-500/25 px-2.5 py-1 font-mono text-[10px] font-bold text-red-100 transition hover:bg-red-500/40 disabled:opacity-50"
                            >
                              {isDeleting ? "DELETING..." : "CONFIRM"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(null)}
                              disabled={isDeleting}
                              className="rounded border border-arcade-border bg-arcade-panel px-2.5 py-1 font-mono text-[10px] text-arcade-text-muted transition hover:text-arcade-text disabled:opacity-50"
                            >
                              CANCEL
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
            )}
          </div>

          {/* Pagination Footer */}
          {totalDocuments > PAGE_LIMIT && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-arcade-border pt-4">
              <span className="font-mono text-[11px] text-arcade-text-muted">
                Showing {skip + 1}–{skip + documents.length} of {totalDocuments}
              </span>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!hasPrevious || listLoading}
                  onClick={() =>
                    fetchDocuments(Math.max(0, skip - PAGE_LIMIT))
                  }
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!hasNext || listLoading}
                  onClick={() => fetchDocuments(skip + PAGE_LIMIT)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
