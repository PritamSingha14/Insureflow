import { useState, type ChangeEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Download,
  ExternalLink,
  FileImage,
  FileText,
  RotateCcw,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { documentApi } from '../api/documentApi';
import { extractApiError } from '../api/axiosClient';
import { useToast } from '../context/ToastContext';
import type { DocumentResponse, DocumentType } from '../types/api';
import { StatusBadge } from './StatusBadge';
import { ConfirmDialog } from './ConfirmDialog';
import { ErrorBanner } from './StateFeedback';
import { formatDateTime, formatEnumLabel, formatFileSize } from '../utils/format';

const DOCUMENT_TYPES: { value: DocumentType; label: string }[] = [
  { value: 'ACCIDENT_PHOTO', label: 'Accident Photograph' },
  { value: 'REPAIR_ESTIMATE', label: 'Repair Estimate' },
  { value: 'DRIVING_LICENSE', label: 'Driving License' },
  { value: 'VEHICLE_RC', label: 'Vehicle RC' },
  { value: 'POLICE_FIR', label: 'Police FIR' },
  { value: 'OTHER', label: 'Other Supporting Document' },
];

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'application/pdf']);
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

interface DocumentManagerProps {
  claimIdOrNumber: string;
  overallStatus?: string;
  readOnly?: boolean;
}

export function DocumentManager({
  claimIdOrNumber,
  overallStatus,
  readOnly = false,
}: DocumentManagerProps) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [documentType, setDocumentType] = useState<DocumentType>('ACCIDENT_PHOTO');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadErrorMessage, setUploadErrorMessage] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DocumentResponse | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    name: string;
    contentType: string;
    url: string;
  } | null>(null);

  const isClosedClaim =
    overallStatus === 'REJECTED' || overallStatus === 'SETTLED';

  const docsQuery = useQuery({
    queryKey: ['documents', claimIdOrNumber],
    queryFn: () => documentApi.listClaimDocuments(claimIdOrNumber),
    enabled: Boolean(claimIdOrNumber),
  });

  const uploadMutation = useMutation({
    mutationFn: () => {
      setUploadErrorMessage(null);
      return documentApi.uploadDocuments({
        claimIdOrNumber,
        documentType,
        files: selectedFiles,
        onProgress: setUploadProgress,
      });
    },
    onSuccess: (uploaded) => {
      showToast({
        variant: 'success',
        title: `${uploaded.length} document${uploaded.length > 1 ? 's' : ''} uploaded`,
        description: 'Stored privately in Amazon S3.',
      });
      setSelectedFiles([]);
      setUploadProgress(0);
      setUploadErrorMessage(null);
      queryClient.invalidateQueries({ queryKey: ['documents', claimIdOrNumber] });
      queryClient.invalidateQueries({ queryKey: ['claim-tracking', claimIdOrNumber] });
      queryClient.invalidateQueries({ queryKey: ['claim', claimIdOrNumber] });
      queryClient.invalidateQueries({ queryKey: ['customer-claims'] });
    },
    onError: (err) => {
      setUploadProgress(0);
      const msg = extractApiError(err).message;
      // Preserve selectedFiles so user can immediately click Retry upload cleanly
      setUploadErrorMessage(
        `${msg} Your existing uploaded files remain saved.`,
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (docId: string) => documentApi.deleteDocument(docId),
    onSuccess: () => {
      showToast({
        variant: 'success',
        title: 'Document removed',
        description: 'Removed from S3 bucket and claim records.',
      });
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['documents', claimIdOrNumber] });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        title: 'Cannot delete document',
        description: extractApiError(err).message,
      });
    },
  });

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files || []);
    const valid: File[] = [];
    for (const file of incoming) {
      if (!ALLOWED_MIME_TYPES.has(file.type)) {
        showToast({
          variant: 'warning',
          title: `Unsupported format: ${file.name}`,
          description: 'Allowed formats: JPG, PNG, and PDF only.',
        });
        continue;
      }
      if (file.size > MAX_SIZE_BYTES) {
        showToast({
          variant: 'warning',
          title: `File too large: ${file.name}`,
          description: 'Maximum allowed file size is 10 MB.',
        });
        continue;
      }
      valid.push(file);
    }
    setUploadErrorMessage(null);
    setSelectedFiles(valid);
    e.target.value = '';
  };

  const handleDownloadOrPreview = async (doc: DocumentResponse, openTab: boolean) => {
    try {
      const presigned = await documentApi.getDownloadUrl(doc.id);
      if (openTab) {
        window.open(presigned.downloadUrl, '_blank', 'noopener,noreferrer');
      } else {
        setPreviewDoc({
          name: doc.originalFileName,
          contentType: doc.contentType,
          url: presigned.downloadUrl,
        });
      }
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Unable to fetch S3 pre-signed URL',
        description: extractApiError(err).message,
      });
    }
  };

  const uploadingLabel =
    selectedFiles.length === 1
      ? `${selectedFiles[0].name}, ${uploadProgress}%`
      : `${selectedFiles.length} files, ${uploadProgress}%`;

  return (
    <div className="space-y-5">
      {!readOnly && !isClosedClaim && (
        <div className="space-y-4 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-[#111827]">
                Document Category
              </label>
              <select
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value as DocumentType)}
                className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#2045E8] focus:outline-none"
              >
                {DOCUMENT_TYPES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1">
              <label className="block text-xs font-semibold text-[#111827]">
                Select Files (JPG, PNG, PDF — max 10 MB)
              </label>
              <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2 text-sm font-medium text-[#111827] transition hover:border-[#2045E8]">
                <UploadCloud className="h-4 w-4 text-[#2045E8]" />
                <span>
                  {selectedFiles.length > 0
                    ? `${selectedFiles.length} file(s) ready`
                    : 'Choose files...'}
                </span>
                <input
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            </div>

            <button
              type="button"
              disabled={selectedFiles.length === 0 || uploadMutation.isPending}
              onClick={() => uploadMutation.mutate()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2045E8] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1a3ad1] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploadMutation.isPending ? 'Uploading...' : 'Upload to S3'}
            </button>
          </div>

          {selectedFiles.length > 0 && !uploadMutation.isPending && !uploadErrorMessage && (
            <div className="flex flex-wrap gap-2">
              {selectedFiles.map((file) => (
                <span
                  key={file.name}
                  className="inline-flex items-center gap-2 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs text-[#111827]"
                >
                  {file.name} ({formatFileSize(file.size)})
                </span>
              ))}
            </div>
          )}

          {/* Clean Upload Progress Card matching reference specification */}
          {uploadMutation.isPending && (
            <div className="border-t-2 border-[#111827] bg-white p-4">
              <p className="text-sm font-bold text-[#111827]">Uploading</p>
              <p className="mt-1 text-xs text-[#6B7280]">{uploadingLabel}</p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                <div
                  className="h-full rounded-full bg-[#2045E8] transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Clean Upload Failed + Retry Card matching reference specification */}
          {uploadErrorMessage && !uploadMutation.isPending && (
            <div className="border-t-2 border-[#111827] bg-white p-4">
              <p className="text-sm font-bold text-[#111827]">Upload failed</p>
              <p className="mt-1 text-xs leading-relaxed text-[#B91C1C]">
                {uploadErrorMessage}
              </p>
              <button
                type="button"
                onClick={() => uploadMutation.mutate()}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#2045E8] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1a3ad1]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Retry upload
              </button>
            </div>
          )}
        </div>
      )}

      {docsQuery.isLoading && (
        <div className="border-t-2 border-[#111827] bg-white p-4">
          <p className="text-sm font-bold text-[#111827]">Loading</p>
          <div className="mt-3 space-y-2">
            <div className="h-3 w-4/5 animate-pulse rounded-full bg-[#E5E7EB]" />
            <div className="h-3 w-full animate-pulse rounded-full bg-[#E5E7EB]" />
            <div className="h-3 w-1/2 animate-pulse rounded-full bg-[#E5E7EB]" />
          </div>
        </div>
      )}

      {docsQuery.isError && (
        <ErrorBanner
          message={extractApiError(docsQuery.error).message}
          onRetry={() => docsQuery.refetch()}
        />
      )}

      {docsQuery.data && docsQuery.data.length === 0 && (
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-4 py-8 text-center text-sm text-[#6B7280]">
          No documents uploaded for this claim yet.
        </div>
      )}

      {docsQuery.data && docsQuery.data.length > 0 && (
        <div className="divide-y divide-[#E5E7EB] overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
          {docsQuery.data.map((doc) => {
            const isImage = doc.contentType.startsWith('image/');
            return (
              <div
                key={doc.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F1F5F9] text-[#111827]">
                    {isImage ? (
                      <FileImage className="h-5 w-5" />
                    ) : (
                      <FileText className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-[#111827]">
                        {doc.originalFileName}
                      </p>
                      <StatusBadge status={doc.verificationStatus} />
                    </div>
                    <p className="mt-0.5 text-xs text-[#6B7280]">
                      {formatEnumLabel(doc.documentType)} • {formatFileSize(doc.fileSize)} •{' '}
                      Uploaded {formatDateTime(doc.uploadedAt)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadOrPreview(doc, false)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827] transition hover:bg-[#F8FAFC]"
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadOrPreview(doc, true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#2045E8]/30 bg-[#2045E8]/8 px-3 py-1.5 text-xs font-semibold text-[#2045E8] transition hover:bg-[#2045E8]/15"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Pre-signed URL
                  </button>
                  {!readOnly && !isClosedClaim && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(doc)}
                      className="inline-flex items-center rounded-lg border border-[#D94F55]/25 p-1.5 text-[#D94F55] transition hover:bg-[#D94F55]/10"
                      aria-label={`Delete ${doc.originalFileName}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pre-signed S3 Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/65 p-4 backdrop-blur-[2px]">
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-3.5">
              <div>
                <p className="text-sm font-bold text-[#111827]">{previewDoc.name}</p>
                <p className="text-xs text-[#6B7280]">
                  Temporary S3 pre-signed URL preview
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewDoc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#D1D5DB] px-3 py-1.5 text-xs font-semibold text-[#111827] hover:bg-[#F8FAFC]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open in Tab
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="rounded-lg bg-[#111827] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E293B]"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-[#F8FAFC] p-4">
              {previewDoc.contentType.startsWith('image/') ? (
                <img
                  src={previewDoc.url}
                  alt={previewDoc.name}
                  className="mx-auto max-h-[70vh] rounded-lg object-contain shadow"
                />
              ) : (
                <iframe
                  src={previewDoc.url}
                  title={previewDoc.name}
                  className="h-[70vh] w-full rounded-lg border border-[#E5E7EB] bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete uploaded document?"
        description={`"${deleteTarget?.originalFileName}" will be permanently removed from Amazon S3 and this claim.`}
        confirmLabel="Delete Document"
        tone="danger"
        isPending={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
