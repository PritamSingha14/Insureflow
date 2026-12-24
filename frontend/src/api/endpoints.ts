// Central endpoint catalog mapped 1:1 to API Gateway routes (http://localhost:8080)

export const API_ENDPOINTS = {
  auth: {
    register: '/api/auth/register',
    login: '/api/auth/login',
    logout: '/api/auth/logout',
    changePassword: '/api/auth/change-password',
  },
  users: {
    me: '/api/users/me',
  },
  admin: {
    officers: '/api/admin/officers',
    officerById: (officerId: string) => `/api/admin/officers/${officerId}`,
    officerStatus: (officerId: string) => `/api/admin/officers/${officerId}/status`,
    systemSummary: '/api/admin/system/summary',
    policies: '/api/admin/policies',
    policyStatus: (policyId: string) => `/api/admin/policies/${policyId}/status`,
    createPolicy: '/api/policies',
  },
  policies: {
    byId: (policyId: string) => `/api/policies/${policyId}`,
    byCustomer: (customerId: string) => `/api/policies/customer/${customerId}`,
    eligibility: (policyId: string) => `/api/policies/${policyId}/eligibility`,
  },
  claims: {
    create: '/api/claims',
    submitDraft: (claimId: string) => `/api/claims/${claimId}/submit`,
    byId: (claimId: string) => `/api/claims/${claimId}`,
    byCustomer: (customerId: string) => `/api/claims/customer/${customerId}`,
    tracking: (claimId: string) => `/api/claims/${claimId}/tracking`,
    history: (claimId: string) => `/api/claims/${claimId}/history`,
    officerPending: '/api/claims/officer/pending',
    officerDashboard: '/api/claims/officer/dashboard',
  },
  documents: {
    byClaim: (claimId: string) => `/api/documents/claim/${claimId}`,
    byId: (documentId: string) => `/api/documents/${documentId}`,
    download: (documentId: string) => `/api/documents/${documentId}/download`,
  },
  reviews: {
    dashboard: '/api/reviews/dashboard',
    pending: '/api/reviews/pending',
    details: (claimId: string) => `/api/reviews/${claimId}`,
    verifyPolicy: (claimId: string) => `/api/reviews/${claimId}/policy`,
    verifyDocuments: (claimId: string) => `/api/reviews/${claimId}/documents`,
    approveOrReject: (claimId: string) => `/api/reviews/${claimId}/approval`,
    retryPaymentInitiation: (claimId: string) => `/api/reviews/${claimId}/retry-payment-initiation`,
    history: (claimId: string) => `/api/reviews/${claimId}/history`,
    assignments: '/api/reviews/assignments',
    assign: (claimId: string) => `/api/reviews/${claimId}/assign`,
  },
  payments: {
    byClaim: (claimId: string) => `/api/payments/claim/${claimId}`,
    byId: (paymentId: string) => `/api/payments/${paymentId}`,
    process: (paymentId: string) => `/api/payments/${paymentId}/process`,
    retry: (paymentId: string) => `/api/payments/${paymentId}/retry`,
  },
} as const;
