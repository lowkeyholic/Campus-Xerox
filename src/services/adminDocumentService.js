import { supabase } from '../lib/supabase'

const BUCKET_NAME = 'student-documents'
const SIGNED_URL_EXPIRY = 60

async function requireAdmin() {
  const { data, error } = await supabase.auth.getUser()

  if (error) throw error

  if (!data.user) {
    throw new Error('Please sign in with the shop admin account.')
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', data.user.id)
    .single()

  if (profileError) throw profileError

  if (profile?.role !== 'admin') {
    throw new Error('Only an authorised shop admin can access uploaded files.')
  }
}

export async function getAdminUploadedFile(uploadId) {
  if (!uploadId) {
    throw new Error('This order item has no upload ID.')
  }

  await requireAdmin()

  const { data: file, error } = await supabase
    .from('student_uploads')
    .select('id, file_name, storage_path, file_size, mime_type')
    .eq('id', uploadId)
    .single()

  if (error) {
    throw new Error(`Could not find uploaded file: ${error.message}`)
  }

  if (!file?.storage_path) {
    throw new Error('The uploaded file has no storage path.')
  }

  const { data: signedData, error: signedError } =
    await supabase.storage
      .from(BUCKET_NAME)
      .createSignedUrl(
        file.storage_path,
        SIGNED_URL_EXPIRY,
        { download: file.file_name }
      )

  if (signedError) {
    throw new Error(`Could not access uploaded file: ${signedError.message}`)
  }

  if (!signedData?.signedUrl) {
    throw new Error('Supabase did not return a download URL.')
  }

  return {
    id: file.id,
    name: file.file_name,
    mimeType: file.mime_type || 'application/octet-stream',
    size: file.file_size,
    signedUrl: signedData.signedUrl,
  }
}