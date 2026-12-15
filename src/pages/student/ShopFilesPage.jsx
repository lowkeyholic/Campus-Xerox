import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  FolderOpen,
  FileText,
  Image as ImageIcon,
  Download,
  Eye,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { ROUTES } from '../../routes/routeConfig'
import {
  SHOP_CATEGORIES,
  getShopFiles,
  downloadShopFileDemo,
} from '../../services/shopLibraryService'
import EmptyState from '../../components/EmptyState'

export default function ShopFilesPage() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All Categories')
  const [files, setFiles] = useState([])
  const [previewFile, setPreviewFile] = useState(null)

  useEffect(() => {
    getShopFiles({ query, category }).then(setFiles)
  }, [query, category])

  const handleSelectToPrint = (file) => {
    navigate(ROUTES.configurePrint, { state: { selectedDocument: file } })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">College Xerox Shop Library</h1>
        <p className="mt-1 text-sm text-slate-600">
          Browse pre-uploaded notes, lab manuals, solved question papers, and official college forms.
        </p>
      </div>

      {/* Search & Category Filter Bar */}
      <section className="card space-y-4">
        <div className="relative">
          <Search
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by subject, file name, or department..."
            className="input pl-10"
            aria-label="Search shop files"
          />
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="File categories">
          {SHOP_CATEGORIES.map((cat) => {
            const active = category === cat
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-navy-800 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            )
          })}
        </div>
      </section>

      {/* Results Grid */}
      {files.length === 0 ? (
        <div className="card">
          <EmptyState icon={FolderOpen} title="No matching shop files">
            Try clearing your search term or switching to All Categories.
          </EmptyState>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {files.map((file) => {
            const Icon = file.fileKind === 'image' ? ImageIcon : FileText
            return (
              <article key={file.id} className="card flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex items-center rounded-md bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy-700">
                      {file.category}
                    </span>
                    <span className="text-xs text-slate-500">
                      {file.pageCount} {file.pageCount === 1 ? 'page' : 'pages'} • {file.sizeLabel}
                    </span>
                  </div>

                  <div className="mt-3 flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-navy-800">
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-semibold text-navy-900">{file.title}</h2>
                      <p className="mt-0.5 truncate text-xs text-slate-500">{file.name}</p>
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 text-sm text-slate-600">
                    {file.previewSummary}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    {file.department} • Sem {file.semester}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setPreviewFile(file)}
                    className="btn btn-secondary text-xs"
                  >
                    <Eye size={15} aria-hidden="true" />
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadShopFileDemo(file)}
                    className="btn btn-secondary text-xs"
                    title="Download demo summary sheet"
                  >
                    <Download size={15} aria-hidden="true" />
                    Download
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectToPrint(file)}
                    className="btn btn-primary ml-auto text-xs"
                  >
                    <SlidersHorizontal size={15} aria-hidden="true" />
                    Select to Print
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Shop File Preview Modal */}
      {previewFile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={previewFile.title}
        >
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded bg-navy-50 px-2 py-0.5 text-xs font-semibold text-navy-700">
                  {previewFile.category}
                </span>
                <h3 className="mt-2 text-lg font-bold text-navy-900">{previewFile.title}</h3>
                <p className="text-xs text-slate-500">{previewFile.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-4 space-y-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
              <p>{previewFile.previewSummary}</p>
              <dl className="grid grid-cols-2 gap-2 border-t border-slate-200 pt-3 text-xs">
                <div>
                  <dt className="text-slate-500">Department</dt>
                  <dd className="font-semibold text-navy-900">{previewFile.department}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Length &amp; Size</dt>
                  <dd className="font-semibold text-navy-900">
                    {previewFile.pageCount} pages ({previewFile.sizeLabel})
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => downloadShopFileDemo(previewFile)}
                className="btn btn-secondary"
              >
                <Download size={16} aria-hidden="true" />
                Download Demo Sheet
              </button>
              <button
                type="button"
                onClick={() => handleSelectToPrint(previewFile)}
                className="btn btn-primary"
              >
                <SlidersHorizontal size={16} aria-hidden="true" />
                Select to Print
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}