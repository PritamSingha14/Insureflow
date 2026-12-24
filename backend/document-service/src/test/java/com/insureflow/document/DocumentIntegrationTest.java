package com.insureflow.document;

import com.insureflow.document.client.ClaimServiceClient;
import com.insureflow.document.dto.response.ClaimInfoDto;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import software.amazon.awssdk.core.exception.SdkClientException;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectResponse;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;

import java.net.URI;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.startsWith;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DocumentIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ClaimServiceClient claimServiceClient;

    @MockitoBean
    private S3Client s3Client;

    @MockitoBean
    private S3Presigner s3Presigner;

    @Test
    @WithMockUser(username = "USR101", roles = "CUSTOMER")
    void uploadDocumentToS3AndGeneratePresignedDownloadUrl() throws Exception {
        ClaimInfoDto claim = new ClaimInfoDto();
        claim.setId("claim-uuid-1");
        claim.setClaimNumber("CLM-2026-000001");
        claim.setCustomerId("USR101");
        claim.setOverallStatus("SUBMITTED");
        claim.setDocumentStatus("PENDING");

        when(claimServiceClient.getClaimInternal("CLM-2026-000001")).thenReturn(claim);
        when(s3Client.putObject(any(PutObjectRequest.class), any(RequestBody.class)))
                .thenReturn(PutObjectResponse.builder().eTag("etag-1").build());

        PresignedGetObjectRequest presigned = mock(PresignedGetObjectRequest.class);
        when(presigned.url()).thenReturn(URI.create("https://s3.ap-south-1.amazonaws.com/test-bucket/signed").toURL());
        when(s3Presigner.presignGetObject(any(GetObjectPresignRequest.class))).thenReturn(presigned);

        byte[] jpegBytes = new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0x01};
        MockMultipartFile photo = new MockMultipartFile(
                "files", "accident-photo.jpg", "image/jpeg", jpegBytes);

        MvcResult uploadResult = mockMvc.perform(multipart("/api/documents/claim/CLM-2026-000001")
                        .file(photo)
                        .param("documentType", "ACCIDENT_PHOTO"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].s3ObjectKey", startsWith("claims/CLM-2026-000001/DOC-")))
                .andReturn();

        String docId = uploadResult.getResponse().getContentAsString()
                .replaceAll(".*\"id\":\"([^\"]+)\".*", "$1");

        mockMvc.perform(get("/api/documents/" + docId + "/download"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.downloadUrl", is("https://s3.ap-south-1.amazonaws.com/test-bucket/signed")));
    }

    @Test
    @WithMockUser(username = "USR101", roles = "CUSTOMER")
    void s3UploadFailureReturns502AndDoesNotSaveMetadata() throws Exception {
        ClaimInfoDto claim = new ClaimInfoDto();
        claim.setId("claim-uuid-2");
        claim.setClaimNumber("CLM-2026-000002");
        claim.setCustomerId("USR101");
        claim.setOverallStatus("SUBMITTED");
        claim.setDocumentStatus("PENDING");

        when(claimServiceClient.getClaimInternal("CLM-2026-000002")).thenReturn(claim);
        when(s3Client.putObject(any(PutObjectRequest.class), any(RequestBody.class)))
                .thenThrow(SdkClientException.create("S3 unreachable"));

        byte[] pdfBytes = new byte[]{'%', 'P', 'D', 'F', '-', '1', '.', '4'};
        MockMultipartFile pdf = new MockMultipartFile(
                "files", "repair-estimate.pdf", "application/pdf", pdfBytes);

        mockMvc.perform(multipart("/api/documents/claim/CLM-2026-000002")
                        .file(pdf)
                        .param("documentType", "REPAIR_ESTIMATE"))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.errorCode", is("DOCUMENT_UPLOAD_FAILED")));

        mockMvc.perform(get("/api/documents/claim/CLM-2026-000002"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }
}
