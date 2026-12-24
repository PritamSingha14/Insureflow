package com.insureflow.user.dto.response;

public class SystemSummaryResponse {

    private String platformName;
    private long totalUsers;
    private long totalCustomers;
    private long totalOfficers;
    private long activeOfficers;
    private long totalAdmins;

    public String getPlatformName() {
        return platformName;
    }

    public void setPlatformName(String platformName) {
        this.platformName = platformName;
    }

    public long getTotalUsers() {
        return totalUsers;
    }

    public void setTotalUsers(long totalUsers) {
        this.totalUsers = totalUsers;
    }

    public long getTotalCustomers() {
        return totalCustomers;
    }

    public void setTotalCustomers(long totalCustomers) {
        this.totalCustomers = totalCustomers;
    }

    public long getTotalOfficers() {
        return totalOfficers;
    }

    public void setTotalOfficers(long totalOfficers) {
        this.totalOfficers = totalOfficers;
    }

    public long getActiveOfficers() {
        return activeOfficers;
    }

    public void setActiveOfficers(long activeOfficers) {
        this.activeOfficers = activeOfficers;
    }

    public long getTotalAdmins() {
        return totalAdmins;
    }

    public void setTotalAdmins(long totalAdmins) {
        this.totalAdmins = totalAdmins;
    }
}
