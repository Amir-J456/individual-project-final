'use client'
import { supabase } from '@/app/lib/supabase'
import {
    Download,
    FileText,
    FolderOpen,
    Search,
    Trash2,
    Upload,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { DOC_TAGS } from './documents.constants'
import { PropertyDocumentDetails } from './documents.model'
import styles from './documents.module.css'

export default function Documents() {
    const [documents, setDocuments] = useState<PropertyDocumentDetails[]>([])
    const [isUploading, setIsUploading] = useState(false)
    const [selectiveTag, setSelectiveTag] = useState('All')
    const [searchTerm, setSearchTerm] = useState('')
    const [error, setError] = useState('')
    const [isUploadTag, setIsUploadTag] = useState('Other')

    const fetchDocumentDetails = async () => {
        const {
            data: { user },
        } = await supabase.auth.getUser()
        if (!user) return
        const { data } = await supabase
            .from('property_docs')
            .select('*')
            .eq('user_id', user.id)
            .order('uploaded_at', { ascending: false })
        if (data) {
            setDocuments(data)
        }
    }

    const handleUpload = async (file: File, tag: string) => {
        setIsUploading(true)
        const {
            data: { user },
        } = await supabase.auth.getUser()
        if (!user) {
            setIsUploading(false)
            return
        }
        const docsPath = `${user.id}/${Date.now()}_${file.name}`
        const { error: uploadError } = await supabase.storage
            .from('property-docs')
            .upload(docsPath, file)
        if (uploadError) {
            setError(uploadError.message)
            setIsUploading(false)
            return
        }
        const { error: dbError } = await supabase.from('property_docs').insert({
            user_id: user.id,
            name: file.name,
            tag,
            type: file.type,
            file_path: docsPath,
            size: file.size,
        })
        if (dbError) {
            setError(dbError.message)
        } else {
            await fetchDocumentDetails()
        }
        setIsUploading(false)
    }

    const handleDelete = async (filePath: string, pdId: number) => {
        const { error: storageError } = await supabase.storage
            .from('property-docs')
            .remove([filePath])
        if (storageError) {
            setError(storageError.message)
            return
        }

        const { error: dbError } = await supabase
            .from('property_docs')
            .delete()
            .eq('pd_id', pdId)
        if (!dbError) {
            setDocuments(documents.filter((doc) => doc.pd_id !== pdId))
        }
    }
    const handleDownloads = async (filePath: string, fileName: string) => {
        const { data: urlData, error: urlError } = await supabase.storage
            .from('property-docs')
            .createSignedUrl(filePath, 3600)
        if (!urlData || urlError) {
            setError(urlError?.message ?? 'Download failed')
            return
        }
        const downloadLink = document.createElement('a')
        downloadLink.href = urlData.signedUrl
        downloadLink.download = fileName
        downloadLink.target = '_blank'
        downloadLink.click()
    }
    useEffect(() => {
        const preventDragConflict = (e: DragEvent) => e.preventDefault()
        window.addEventListener('dragover', preventDragConflict)
        window.addEventListener('drop', preventDragConflict)
        return () => {
            window.removeEventListener('dragover', preventDragConflict)
            window.removeEventListener('drop', preventDragConflict)
        }
    }, [])

    useEffect(() => {
        fetchDocumentDetails()
    }, [])

    const filtered = documents.filter(
        (doc) =>
            (selectiveTag === 'All' || doc.tag === selectiveTag) &&
            doc.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    const formatSize = (bytes: number) =>
        bytes < 1048576
            ? `${(bytes / 1024).toFixed(0)} KB`
            : `${(bytes / 1048576).toFixed(1)} MB`
    return (
        <div className={styles.documentsPage}>
            <div>
                <h1 className={styles.documentsHeader}>Documents Manager</h1>
                <p className={styles.muted}>
                    Upload and organise your property documents
                </p>
            </div>
            {error && <p className={styles.onError}>{error}</p>}
            <div className={styles.statsRows}>
                <div className={styles.statsArea}>
                    <p className={styles.statsLabel}>Total Documents</p>
                    <p className={styles.statValue}>{documents.length}</p>
                </div>
                <div className={styles.statsArea}>
                    <p className={styles.statsLabel}>Total Storage</p>
                    <p className={styles.statValue}>
                        {formatSize(
                            documents.reduce(
                                (sum, doc) => sum + (doc.size ?? 0),
                                0
                            )
                        )}
                    </p>
                </div>{' '}
                <div className={styles.statsArea}>
                    <p className={styles.statsLabel}>Categories</p>
                    <p className={styles.statValue}>{DOC_TAGS.length}</p>
                </div>
                <div className={styles.statsArea}>
                    <p className={styles.statsLabel}>Last Upload</p>
                    <p className={styles.statValue}>
                        {documents[0]
                            ? new Date(
                                  documents[0].uploaded_at
                              ).toLocaleDateString('en-GB', {
                                  day: 'numeric',
                                  month: 'short',
                              })
                            : '-'}
                    </p>
                </div>
            </div>
            <select
                className={styles.uploadTagSelection}
                value={isUploadTag}
                onChange={(e) => setIsUploadTag(e.target.value)}
                onDrag={(e) => e.preventDefault()}
                onDrop={(e) => e.stopPropagation()}
            >
                {DOC_TAGS.map((tag) => (
                    <option key={tag} value={tag}>
                        {tag}
                    </option>
                ))}
            </select>
            <div className={styles.uploadArea}>
                <label
                    className={styles.uploadBox}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        const droppedFile = e.dataTransfer.files?.[0]
                        if (droppedFile) handleUpload(droppedFile, isUploadTag)
                    }}
                >
                    <Upload size={32} color="var(--color-text-muted)" />
                    <p>Click to upload or simply drag and drop</p>
                    <p className={styles.muted}>
                        {' '}
                        PDF, JPG, PNG supported. Up to 10MB
                    </p>
                    <input
                        type="file"
                        className={styles.hiddenInput}
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => {
                            const doc = e.target.files?.[0]
                            if (doc) handleUpload(doc, isUploadTag)
                        }}
                    />
                    {isUploading && <span className={styles.loadingSpinAnim} />}
                </label>
            </div>
            <div className={styles.searchBar}>
                <Search size={16} color="var(--color-text-muted)" />
                <input
                    type="text"
                    className={styles.searchInput}
                    placeholder="search..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            <div className={styles.tagFilters}>
                {['All', ...DOC_TAGS].map((tag) => (
                    <button
                        key={tag}
                        onClick={() => setSelectiveTag(tag)}
                        className={
                            selectiveTag === tag
                                ? styles.tagActive
                                : styles.tagButton
                        }
                    >
                        <FolderOpen size={14} />
                        {tag}
                    </button>
                ))}
            </div>
            <div className={styles.tableListContainer}>
                {filtered.length === 0 ? (
                    <div className={styles.emptyState}>
                        <FileText size={40} color="var(--color-text-muted)" />
                        <p>
                            {searchTerm
                                ? 'No documents match the search'
                                : 'No documents yet, feel free to upload one above!'}
                        </p>
                    </div>
                ) : (
                    <table className={styles.tableList}>
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Tag</th>
                                <th>Size</th>
                                <th>Uploaded</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((doc) => (
                                <tr key={doc.pd_id}>
                                    <td>
                                        <div className={styles.docName}>
                                            <FileText size={16} />
                                            {doc.name}
                                        </div>
                                    </td>
                                    <td>
                                        <span className={styles.tagBadge}>
                                            {doc.tag ?? 'Other'}
                                        </span>
                                    </td>
                                    <td>{formatSize(doc.size ?? 0)}</td>
                                    <td>
                                        {new Date(
                                            doc.uploaded_at
                                        ).toLocaleDateString('en-GB', {
                                            day: 'numeric',
                                            month: 'short',
                                            year: 'numeric',
                                        })}
                                    </td>
                                    <td>
                                        <div className={styles.subSection}>
                                            <button
                                                onClick={() =>
                                                    handleDownloads(
                                                        doc.file_path,
                                                        doc.name
                                                    )
                                                }
                                                title="Download"
                                            >
                                                <Download size={15} />
                                            </button>
                                            <button
                                                onClick={() =>
                                                    handleDelete(
                                                        doc.file_path,
                                                        doc.pd_id
                                                    )
                                                }
                                                title="Delete"
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    )
}
