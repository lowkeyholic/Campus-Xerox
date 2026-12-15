
import { supabase } from '../lib/supabase'
import { UPLOAD_RULES } from '../config/appConfig'

const BUCKET_NAME = 'student-documents'
const SIGNED_URL_EXPIRY = 60 * 60

// Stores temporary preview URLs for the active browser session.
const previewUrlRegistry = new Map()

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function validateUploadFile(file) {
  if (!file) {
    return { valid: false, error: 'No file selected.' }
  }

  if (!UPLOAD_RULES.acceptedMimeTypes.includes(file.type)) {
    return {
      valid: false,
      error: `Unsupported file type (${file.type || 'unknown'}). Allowed: ${UPLOAD_RULES.acceptedExtensionsLabel}.`,
    }
  }

  const maxBytes = UPLOAD_RULES.maxFileSizeMB * 1024 * 1024

  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `File exceeds ${UPLOAD_RULES.maxFileSizeMB} MB limit (${formatFileSize(file.size)}).`,
    }
  }

  return { valid: true, error: null }
}

// Always use the authenticated Supabase user's UUID.
async function getAuthenticatedUser() {
  const { data, error } = await supabase.auth.getUser()

  if (error) throw error

  if (!data.user) {
    throw new Error(
      'Please sign in to your Campus Xerox account.'
    )
  }

  return data.user
}

// Best-effort PDF page count detection.
// Do not use this estimate as the final billing page count.
async function detectExactPageCount(file) {
  if (!file || file.type?.startsWith('image/')) return 1

  const isPdf =
    file.type === 'application/pdf' ||
    file.name?.toLowerCase().endsWith('.pdf')

  if (isPdf && typeof file.arrayBuffer === 'function') {
    try {
      const buffer = await file.arrayBuffer()
      const text = new TextDecoder('latin1').decode(buffer)

      const forwardMatches = [
        ...text.matchAll(/\/Type\s*\/Pages\b[\s\S]{0,800}?\/Count\s+(\d+)/g),
      ]

      const reverseMatches = [
        ...text.matchAll(/\/Count\s+(\d+)[\s\S]{0,800}?\/Type\s*\/Pages\b/g),
      ]

      const candidateCounts = [...forwardMatches, ...reverseMatches]
        .map((match) => Number(match[1]))
        .filter((count) => Number.isInteger(count) && count > 0)

      if (candidateCounts.length > 0) {
        return Math.max(...candidateCounts)
      }

      const pageNodes = text.match(/\/Type\s*\/Page\b(?![A-Za-z])/g)

      if (pageNodes?.length > 0) {
        return pageNodes.length
      }
    } catch {
      // Continue with fallback estimate.
    }
  }

  return Math.max(1, Math.min(120, Math.round(file.size / (65 * 1024))))
}

function createSafeFileName(fileName) {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, '_')
}

function createUploadId() {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function mapUploadRecord(item, previewUrl = null) {
  const isPdf =
    item.mime_type === 'application/pdf' ||
    item.file_name?.toLowerCase().endsWith('.pdf')

  return {
    id: item.id,
    sourceType: 'upload',
    studentId: item.student_id,
    name: item.file_name,
    mimeType: item.mime_type,
    fileKind: isPdf ? 'pdf' : 'image',
    sizeBytes: item.file_size,
    sizeLabel: formatFileSize(item.file_size),
    pageCount: item.page_count || 1,
    status: item.status || 'ready',
    uploadedAt: item.created_at,
    previewUrl,
    sessionActive: Boolean(previewUrl),
  }
}

// Get the current student's uploaded documents.
export async function getStudentUploads() {
  const user = await getAuthenticatedUser()

  const { data, error } = await supabase
    .from('student_uploads')
    .select(
      'id, student_id, file_name, storage_path, file_size, mime_type, page_count, status, created_at'
    )
    .eq('student_id', user.id)
    .order('created_at', { ascending: false })

  if (error) throw error

  const uploads = await Promise.all(
    (data || []).map(async (item) => {
      const { data: signedData, error: signedError } =
        await supabase.storage
          .from(BUCKET_NAME)
          .createSignedUrl(item.storage_path, SIGNED_URL_EXPIRY)

      const previewUrl = signedError
        ? null
        : signedData?.signedUrl || null

      if (previewUrl) {
        previewUrlRegistry.set(item.id, previewUrl)
      }

      return mapUploadRecord(item, previewUrl)
    })
  )

  return uploads
}

// Upload the actual document and save its database record.
export async function addStudentUpload(studentId, file) {
  const validation = validateUploadFile(file)

  if (!validation.valid) {
    throw new Error(validation.error)
  }

  const user = await getAuthenticatedUser()
  const pageCount = await detectExactPageCount(file)

  const uploadId = createUploadId()
  const safeFileName = createSafeFileName(file.name)
  const storagePath = `${user.id}/${uploadId}-${safeFileName}`

  // Upload document to private Supabase Storage.
  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(storagePath, file, {
      contentType: file.type,
      upsert: false,
    })

  if (uploadError) throw uploadError

  // Save document information in the database.
  const { data, error: insertError } = await supabase
    .from('student_uploads')
    .insert({
      student_id: user.id,
      file_name: file.name,
      storage_path: storagePath,
      file_size: file.size,
      mime_type: file.type,
      page_count: pageCount,
      status: 'ready',
    })
    .select()
    .single()

  // Roll back Storage upload if database insertion fails.
  if (insertError) {
    await supabase.storage
      .from(BUCKET_NAME)
      .remove([storagePath])

    throw insertError
  }

  // Generate temporary preview URL.
  const { data: signedData } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUrl(storagePath, SIGNED_URL_EXPIRY)

  const previewUrl = signedData?.signedUrl || null

  if (previewUrl) {
    previewUrlRegistry.set(data.id, previewUrl)
  }

  return mapUploadRecord(data, previewUrl)
}

// Delete only a document belonging to the logged-in student.
export async function removeStudentUpload(studentId, uploadId) {
  const user = await getAuthenticatedUser()

  const { data: upload, error: findError } = await supabase
    .from('student_uploads')
    .select('id, storage_path')
    .eq('id', uploadId)
    .eq('student_id', user.id)
    .single()

  if (findError) throw findError

  // Remove the file from Storage.
  const { error: storageError } = await supabase.storage
    .from(BUCKET_NAME)
    .remove([upload.storage_path])

  if (storageError) throw storageError

  // Remove the database record.
  const { error: deleteError } = await supabase
    .from('student_uploads')
    .delete()
    .eq('id', uploadId)
    .eq('student_id', user.id)

  if (deleteError) throw deleteError

  previewUrlRegistry.delete(uploadId)

  return getStudentUploads()
}

// Get preview URL from the current browser session.
export function getUploadPreviewUrl(uploadId) {
  return previewUrlRegistry.get(uploadId) || null
}
