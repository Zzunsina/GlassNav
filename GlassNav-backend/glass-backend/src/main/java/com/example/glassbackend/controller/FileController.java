package com.example.glassbackend.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.io.IOException;
import java.nio.file.*;
import java.util.*;

@RestController
@RequestMapping("/api/upload")

public class FileController {

    private static final Set<String> ALLOWED_EXT = Set.of("jpg", "jpeg", "png", "webp", "gif");

    @Value("${file.upload-dir}")
    private String uploadDir;

    @PostMapping
    public ResponseEntity<?> upload(@RequestParam("files") List<MultipartFile> files) throws IOException {
        Path dir = Paths.get(uploadDir).toAbsolutePath().normalize();
        Files.createDirectories(dir);

        List<String> urls = new ArrayList<>();
        for (MultipartFile file : files) {
            if (file.isEmpty()) continue;

            String original = Optional.ofNullable(file.getOriginalFilename()).orElse("");
            String ext = original.contains(".")
                    ? original.substring(original.lastIndexOf('.') + 1).toLowerCase()
                    : "";
            String contentType = Optional.ofNullable(file.getContentType()).orElse("");

            if (!ALLOWED_EXT.contains(ext) || !contentType.startsWith("image/")) {
                return ResponseEntity.badRequest().body("이미지 파일(jpg, png, webp, gif)만 업로드할 수 있습니다.");
            }

            // 원본 파일명은 쓰지 않고 랜덤 이름으로 저장 (중복, 경로 조작 방지)
            String savedName = UUID.randomUUID() + "." + ext;
            Files.copy(file.getInputStream(), dir.resolve(savedName), StandardCopyOption.REPLACE_EXISTING);

            // WebConfig 매핑에 맞춰 /images/ 로 반환
            urls.add("/images/" + savedName);
        }
        return ResponseEntity.ok(urls);
    }
}