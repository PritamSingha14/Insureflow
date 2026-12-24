package com.insureflow.document.validation;

import com.insureflow.document.exception.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class DocumentFileValidatorTest {

    private final DocumentFileValidator validator = new DocumentFileValidator();

    @Test
    void acceptsValidJpegMagicBytes() {
        byte[] jpegBytes = new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0x00};
        MockMultipartFile file = new MockMultipartFile(
                "files", "../../accident-photo.jpg", "image/jpeg", jpegBytes);

        String sanitized = validator.validateAndSanitizeFileName(file);
        assertEquals("accident-photo.jpg", sanitized);
    }

    @Test
    void rejectsExeDisguisedAsPdf() {
        byte[] fakePdf = "MZ_NOT_A_PDF".getBytes(StandardCharsets.UTF_8);
        MockMultipartFile file = new MockMultipartFile(
                "files", "estimate.pdf", "application/pdf", fakePdf);

        ApiException ex = assertThrows(ApiException.class, () -> validator.validateAndSanitizeFileName(file));
        assertEquals("INVALID_DOCUMENT", ex.getErrorCode());
    }
}
