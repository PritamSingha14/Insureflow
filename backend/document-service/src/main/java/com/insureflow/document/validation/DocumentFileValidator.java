package com.insureflow.document.validation;

import com.insureflow.document.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Locale;
import java.util.Set;

// Validates uploaded file size, extension, MIME type, and binary signature (magic bytes).
@Component
public class DocumentFileValidator {

    private static final long MAX_FILE_SIZE_BYTES = 10L * 1024 * 1024;
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "pdf");
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of("image/jpeg", "image/png", "application/pdf");

    public String validateAndSanitizeFileName(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DOCUMENT", "Uploaded file cannot be empty.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DOCUMENT",
                    "File size exceeds 10 MB limit.");
        }

        String originalName = file.getOriginalFilename();
        if (originalName == null || originalName.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DOCUMENT", "File name is missing.");
        }

        // Strip directory segments to avoid path traversal in S3 object keys
        String cleanName = originalName.replace("\\", "/");
        int slashIdx = cleanName.lastIndexOf('/');
        if (slashIdx >= 0) {
            cleanName = cleanName.substring(slashIdx + 1);
        }
        cleanName = cleanName.replaceAll("[^a-zA-Z0-9._-]", "_");

        String ext = extractExtension(cleanName);
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DOCUMENT",
                    "Only JPG, JPEG, PNG, and PDF files are allowed.");
        }

        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase(Locale.ROOT) : "";
        if (!ALLOWED_CONTENT_TYPES.contains(contentType)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DOCUMENT",
                    "Unsupported file MIME type: " + contentType);
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DOCUMENT", "Could not read uploaded file.");
        }

        if (!matchesMagicBytes(ext, bytes)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DOCUMENT",
                    "File contents do not match the declared file extension.");
        }

        return cleanName;
    }

    private String extractExtension(String name) {
        int dot = name.lastIndexOf('.');
        if (dot < 0 || dot == name.length() - 1) {
            return "";
        }
        return name.substring(dot + 1).toLowerCase(Locale.ROOT);
    }

    private boolean matchesMagicBytes(String ext, byte[] bytes) {
        if (bytes.length < 4) {
            return false;
        }
        return switch (ext) {
            case "jpg", "jpeg" -> (bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8 && (bytes[2] & 0xFF) == 0xFF;
            case "png" -> (bytes[0] & 0xFF) == 0x89 && bytes[1] == 'P' && bytes[2] == 'N' && bytes[3] == 'G';
            case "pdf" -> bytes[0] == '%' && bytes[1] == 'P' && bytes[2] == 'D' && bytes[3] == 'F';
            default -> false;
        };
    }
}
