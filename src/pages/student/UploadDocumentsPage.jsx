
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import mammoth from 'mammoth/mammoth.browser'
import DOMPurify from 'dompurify'

import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  File,
  Trash2,
  SlidersHorizontal,
  CheckCircle2,
  AlertCircle,
  Eye,
  X,
  Info,
  Loader2,
} from 'lucide-react'

import { useAuth } from '../../context/AuthContext'
import { UPLOAD_RULES } from '../../config/appConfig'
import { ROUTES } from '../../routes/routeConfig'
import {
  addStudentUpload,
  getStudentUploads,
  removeStudentUpload,
} from '../../services/documentService'
import EmptyState from '../../components/EmptyState'

function getExtension(fileName = '') {
  return fileName.split('.').pop()?.toLowerCase() || ''
}

export default function UploadDocumentsPage() {
  const { student } = useAuth()
  const navigate = useNavigate()
  const fileInputRef = useRef(null)

  const [uploads, setUploads] = useState([])
  const [dragActive, setDragActive] = useState(false)
  const [uploadingStatus, setUploadingStatus] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [previewDoc, setPreviewDoc] = useState(null)

  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewHtml, setPreviewHtml] = useState('')
  const [previewError, setPreviewError] = useState('')

  useEffect(() => {
    let active = true

    getStudentUploads()
      .then((data) => {
        if (active) setUploads(data)
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Could not load documents.')
        }
      })

    return () => {
      active = false
    }
  }, [])

  // Load and render DOCX documents inside the preview modal.
  useEffect(() => {
    if (!previewDoc || previewDoc.fileKind !== 'word') {
      setPreviewLoading(false)
      setPreviewHtml('')
      setPreviewError('')
      return
    }

    const extension = getExtension(previewDoc.name)

    if (extension === 'doc') {
      setPreviewLoading(false)
      setPreviewHtml('')
      setPreviewError(
        'Preview is not available for older Word (.doc) files. Please upload a DOCX or PDF file to preview.'
      )
      return
    }

    if (extension !== 'docx') {
      setPreviewLoading(false)
      setPreviewError('This Word document format is not supported for preview.')
      return
    }

    let active = true

    async function renderDocx() {
      try {
        setPreviewLoading(true)
        setPreviewHtml('')
        setPreviewError('')

        if (!previewDoc.previewUrl) {
          throw new Error('Could not access the document preview. Please refresh your documents and try again.')
        }

        const response = await fetch(previewDoc.previewUrl)

        if (!response.ok) {
          throw new Error('Could not download the document for preview. Please try again.')
        }

        const arrayBuffer = await response.arrayBuffer()

        const result = await mammoth.convertToHtml({ arrayBuffer })

        if (!active) return

        const safeHtml = DOMPurify.sanitize(result.value, {
          USE_PROFILES: { html: true },
        })

        setPreviewHtml(safeHtml)

        if (!safeHtml.trim()) {
          setPreviewError('This document does not contain any previewable content.')
        }
      } catch (err) {
        if (active) {
          setPreviewError(
            err.message || 'Could not generate the Word document preview.'
          )
        }
      } finally {
        if (active) {
          setPreviewLoading(false)
        }
      }
    }

    renderDocx()

    return () => {
      active = false
    }
  }, [previewDoc])

  const processFiles = async (fileList) => {
    setError('')
    setSuccess('')

    const files = Array.from(fileList || [])

    if (files.length === 0) return

    let successfulUploads = 0
    const failedUploads = []

    for (const file of files) {
      try {
        setUploadingStatus({
          name: file.name,
          state: 'Uploading to secure cloud storage...',
        })

        await addStudentUpload(student?.studentId, file)

        const updated = await getStudentUploads()
        setUploads(updated)

        successfulUploads += 1
      } catch (err) {
        failedUploads.push(`${file.name}: ${err.message || 'Upload failed.'}`)
      }
    }

    setUploadingStatus(null)

    if (successfulUploads > 0) {
      setSuccess(
        `${successfulUploads} file${successfulUploads === 1 ? '' : 's'} uploaded successfully.`
      )
    }

    if (failedUploads.length > 0) {
      setError(failedUploads.join('\n'))
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragActive(false)
    processFiles(e.dataTransfer.files)
  }

  const handleRemove = async (uploadId) => {
    try {
      setError('')
      setSuccess('')

      const updated = await removeStudentUpload(
        student?.studentId,
        uploadId
      )

      setUploads(updated)

      if (previewDoc?.id === uploadId) {
        setPreviewDoc(null)
      }

      setSuccess('Document removed successfully.')
    } catch (err) {
      setError(err.message || 'Could not remove document.')
    }
  }

  const handleSelectForPrint = (doc) => {
    navigate(ROUTES.configurePrint, {
      state: { selectedDocument: doc },
    })
  }

  const getFileIcon = (fileKind) => {
    if (fileKind === 'pdf') return FileText
    if (fileKind === 'word') return File
    return ImageIcon
  }

  const closePreview = () => {
    setPreviewDoc(null)
    setPreviewHtml('')
    setPreviewError('')
    setPreviewLoading(false)
  }

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-bold text-navy-900">
          Upload Documents
        </h1>

        <p className="mt-1 text-sm text-slate-600">
          Select PDF, Word documents or images from your device to configure and queue for printing.
        </p>
      </div>

      {/* Cloud storage notice */}
      <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
        <Info size={18} className="mt-0.5 shrink-0" aria-hidden="true" />

        <p>
          <span className="font-semibold">Secure Cloud Storage:</span>{' '}
          Your documents are uploaded to Supabase and associated with your student account.
        </p>
      </div>

      {/* Upload section */}
      <section className="card">
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragActive(true)
          }}
          onDragLeave={(e) => {
            e.preventDefault()
            setDragActive(false)
          }}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition ${
            dragActive
              ? 'border-navy-600 bg-navy-50'
              : 'border-slate-300 bg-slate-50/60 hover:border-navy-400'
          }`}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-navy-100 text-navy-700">
            <UploadCloud size={24} aria-hidden="true" />
          </div>

          <h2 className="mt-3 text-base font-semibold text-navy-900">
            Drag &amp; drop your files here
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Supported formats: {UPLOAD_RULES.acceptedExtensionsLabel}
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Maximum file size: {UPLOAD_RULES.maxFileSizeMB} MB per file
          </p>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png,image/webp"
            onChange={(e) => processFiles(e.target.files)}
            className="hidden"
            aria-label="Choose documents to upload"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={!!uploadingStatus}
            className="btn btn-primary mt-4 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <UploadCloud size={16} aria-hidden="true" />
            Choose Files
          </button>
        </div>

        {/* Upload progress */}
        {uploadingStatus && (
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-navy-50 px-4 py-3 text-sm font-medium text-navy-800">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-navy-600" />

            <span className="min-w-0 break-words">
              Uploading{' '}
              <span className="font-semibold">
                {uploadingStatus.name}
              </span>
              {' '}— {uploadingStatus.state}
            </span>
          </div>
        )}

        {/* Success message */}
        {success && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
          >
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span className="whitespace-pre-line">{error}</span>
          </div>
        )}
      </section>

      {/* Uploaded files list */}
      <section className="card space-y-4" aria-labelledby="uploaded-list-h">
        <div className="flex items-center justify-between">
          <h2
            id="uploaded-list-h"
            className="text-lg font-semibold text-navy-900"
          >
            Selected Documents ({uploads.length})
          </h2>
        </div>

        {uploads.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No documents selected yet"
          >
            Upload a PDF, Word document, assignment or poster image above to get started.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-slate-200">
            {uploads.map((doc) => {
              const Icon = getFileIcon(doc.fileKind)

              return (
                <li
                  key={doc.id}
                  className="flex flex-col justify-between gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
                      <Icon size={20} aria-hidden="true" />
                    </span>

                    <div className="min-w-0">
                      <p className="break-all font-semibold text-navy-900">
                        {doc.name}
                      </p>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span className="font-medium uppercase text-slate-700">
                          {doc.fileKind === 'word'
                            ? 'Word document'
                            : doc.fileKind}
                        </span>

                        <span>•</span>
                        <span>{doc.sizeLabel}</span>
                        <span>•</span>

                        <span>
                          ~{doc.pageCount}{' '}
                          {doc.pageCount === 1 ? 'page' : 'pages'}
                        </span>

                        <span>•</span>

                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                          <CheckCircle2 size={13} aria-hidden="true" />
                          Ready (Cloud)
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {doc.previewUrl && (
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(doc)}
                        className="btn btn-secondary text-xs"
                      >
                        <Eye size={15} aria-hidden="true" />
                        Preview
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleSelectForPrint(doc)}
                      className="btn btn-primary text-xs"
                    >
                      <SlidersHorizontal size={15} aria-hidden="true" />
                      Configure &amp; Print
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemove(doc.id)}
                      aria-label={`Remove ${doc.name}`}
                      className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* File preview modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview of ${previewDoc.name}`}
        >
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div className="min-w-0">
                <h3 className="truncate font-semibold text-navy-900">
                  {previewDoc.name}
                </h3>

                <p className="text-xs text-slate-500">
                  {previewDoc.sizeLabel} • ~{previewDoc.pageCount}{' '}
                  {previewDoc.pageCount === 1 ? 'page' : 'pages'}
                </p>
              </div>

              <button
                type="button"
                onClick={closePreview}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close preview"
              >
                <X size={20} />
              </button>
            </div>

            <div className="min-h-[200px] flex-1 overflow-auto bg-slate-100 p-4">
              {previewDoc.fileKind === 'image' ? (
                <img
                  src={previewDoc.previewUrl}
                  alt={previewDoc.name}
                  className="mx-auto max-h-[65vh] rounded-lg object-contain shadow"
                />
              ) : previewDoc.fileKind === 'pdf' ? (
                <iframe
                  src={previewDoc.previewUrl}
                  title={previewDoc.name}
                  className="h-[65vh] w-full rounded-lg border border-slate-200 bg-white"
                />
              ) : getExtension(previewDoc.name) === 'doc' ? (
                <div className="mx-auto max-w-lg rounded-xl border border-amber-200 bg-amber-50 p-6 text-center">
                  <Info className="mx-auto mb-3 text-amber-600" size={30} />
                  <h4 className="font-semibold text-amber-900">
                    Preview not available
                  </h4>
                  <p className="mt-2 text-sm text-amber-800">
                    Older Word (.doc) files cannot be previewed here. Please upload a DOCX or PDF file to preview.
                  </p>
                  <p className="mt-2 text-xs text-amber-700">
                    You can still configure and print this document.
                  </p>
                </div>
              ) : previewLoading ? (
                <div className="flex min-h-[250px] flex-col items-center justify-center gap-3 text-sm text-slate-600">
                  <Loader2 size={30} className="animate-spin text-navy-700" />
                  Preparing Word document preview...
                </div>
              ) : previewError ? (
                <div className="mx-auto max-w-lg rounded-xl border border-red-200 bg-red-50 p-6 text-center">
                  <AlertCircle className="mx-auto mb-3 text-red-600" size={30} />
                  <h4 className="font-semibold text-red-900">
                    Could not preview document
                  </h4>
                  <p className="mt-2 text-sm text-red-700">
                    {previewError}
                  </p>
                </div>
              ) : (
                <article
                  className="mx-auto min-h-[60vh] max-w-3xl overflow-x-auto rounded-lg bg-white p-6 text-sm leading-relaxed text-slate-800 shadow-sm [&_table]:my-4 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-slate-300 [&_td]:p-2 [&_th]:border [&_th]:border-slate-300 [&_th]:bg-slate-100 [&_th]:p-2 [&_p]:my-3 [&_img]:max-w-full [&_img]:h-auto [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6"
                  dangerouslySetInnerHTML={{ __html: previewHtml }}
                />
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3">
              <button
                type="button"
                onClick={closePreview}
                className="btn btn-secondary"
              >
                Close
              </button>

              <button
                type="button"
                onClick={() => handleSelectForPrint(previewDoc)}
                className="btn btn-primary"
              >
                <SlidersHorizontal size={16} aria-hidden="true" />
                Configure &amp; Print
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
