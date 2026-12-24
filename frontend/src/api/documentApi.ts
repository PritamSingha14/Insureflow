import { axiosClient } from './axiosClient';
import { API_ENDPOINTS } from './endpoints';
import type {
  DocumentDownloadResponse,
  DocumentResponse,
  DocumentType,
} from '../types/api';

export const documentApi = {
  uploadDocuments: async (params: {
    claimIdOrNumber: string;
    documentType: DocumentType;
    files: File[];
    onProgress?: (percent: number) => void;
  }): Promise<DocumentResponse[]> => {
    const formData = new FormData();
    // Exact backend part name expected by DocumentController (@RequestPart("files"))
    params.files.forEach((file) => {
      formData.append('files', file);
    });

    // Do NOT manually specify multipart Content-Type; browser adds exact boundary automatically
    const { data } = await axiosClient.post<DocumentResponse[]>(
      API_ENDPOINTS.documents.byClaim(params.claimIdOrNumber),
      formData,
      {
        params: { documentType: params.documentType },
        timeout: 60000,
        onUploadProgress: (evt) => {
          if (params.onProgress && evt.total) {
            const pct = Math.min(100, Math.round((evt.loaded * 100) / evt.total));
            params.onProgress(pct);
          }
        },
      },
    );
    return data;
  },

  listClaimDocuments: async (
    claimIdOrNumber: string,
  ): Promise<DocumentResponse[]> => {
    const { data } = await axiosClient.get<DocumentResponse[]>(
      API_ENDPOINTS.documents.byClaim(claimIdOrNumber),
    );
    return data;
  },

  getDownloadUrl: async (
    documentId: string,
  ): Promise<DocumentDownloadResponse> => {
    const { data } = await axiosClient.get<DocumentDownloadResponse>(
      API_ENDPOINTS.documents.download(documentId),
    );
    return data;
  },

  deleteDocument: async (documentId: string): Promise<{ message: string }> => {
    const { data } = await axiosClient.delete<{ message: string }>(
      API_ENDPOINTS.documents.byId(documentId),
    );
    return data;
  },
};
