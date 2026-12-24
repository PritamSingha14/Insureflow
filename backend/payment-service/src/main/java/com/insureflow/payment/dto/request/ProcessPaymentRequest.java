package com.insureflow.payment.dto.request;

// Optional simulation parameters allowing deterministic testing of failure and retry flows.
public class ProcessPaymentRequest {

    private boolean simulateFailure = false;
    private String failureReason;

    public boolean isSimulateFailure() {
        return simulateFailure;
    }

    public void setSimulateFailure(boolean simulateFailure) {
        this.simulateFailure = simulateFailure;
    }

    public String getFailureReason() {
        return failureReason;
    }

    public void setFailureReason(String failureReason) {
        this.failureReason = failureReason;
    }
}
