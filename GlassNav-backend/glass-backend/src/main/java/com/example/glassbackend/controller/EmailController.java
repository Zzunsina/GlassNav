package com.example.glassbackend.controller;

import com.example.glassbackend.service.EmailService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/email")

public class EmailController {

    @Autowired
    private EmailService emailService;

    // 인증번호 전송 요청
    @PostMapping("/send")
    public ResponseEntity<String> sendEmail(@RequestBody Map<String, String> request) {
        String email = request.get("uemail");
        try {
            String result = emailService.sendAuthCode(email);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(e.getMessage());
        }
    }

    // 인증번호 확인 요청
    @PostMapping("/verify")
    public ResponseEntity<Boolean> verifyEmail(@RequestBody Map<String, String> request) {
        String email = request.get("uemail");
        String code = request.get("code");
        boolean isValid = emailService.verifyCode(email, code);
        return ResponseEntity.ok(isValid);
    }
}