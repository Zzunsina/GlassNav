package com.example.glassbackend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class EmailService {

    private static final long EXPIRE_MS = 5 * 60 * 1000;   // 인증번호 유효 5분
    private static final int MAX_ATTEMPTS = 5;             // 최대 5번까지 시도
    private static final SecureRandom RANDOM = new SecureRandom();

    private static class AuthEntry {
        final String code;
        final long expiresAt;
        int attempts = 0;

        AuthEntry(String code, long expiresAt) {
            this.code = code;
            this.expiresAt = expiresAt;
        }
    }

    @Autowired
    private JavaMailSender mailSender;

    // 이메일별 인증번호 임시 저장소 (실무에서는 Redis 등 활용 권장)
    private static final Map<String, AuthEntry> emailAuthStorage = new ConcurrentHashMap<>();

    // 1. 인증 메일 발송
    public String sendAuthCode(String email) {
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("이메일을 입력해주세요.");
        }
        StringBuilder numStr = new StringBuilder();
        for (int i = 0; i < 6; i++) {
            numStr.append(RANDOM.nextInt(10));
        }
        String authCode = numStr.toString();
        emailAuthStorage.put(email, new AuthEntry(authCode, System.currentTimeMillis() + EXPIRE_MS));

        try {
            sendMail(email, "[Brilton] 본인인증 안내 메일",
                    "요청하신 본인인증 번호는 [" + authCode + "] 입니다. 5분 안에 화면에 입력해주세요.");
            return "인증번호가 이메일로 전송되었습니다.";
        } catch (Exception e) {
            emailAuthStorage.remove(email);
            throw new RuntimeException("이메일 전송 실패: " + e.getMessage());
        }
    }

    // 2. 인증번호 검증 (성공하면 재사용 못 하게 삭제)
    public synchronized boolean verifyCode(String email, String code) {
        if (email == null || code == null) return false;
        AuthEntry entry = emailAuthStorage.get(email);
        if (entry == null) return false;

        if (System.currentTimeMillis() > entry.expiresAt || entry.attempts >= MAX_ATTEMPTS) {
            emailAuthStorage.remove(email);
            return false;
        }
        if (entry.code.equals(code)) {
            emailAuthStorage.remove(email);
            return true;
        }
        entry.attempts++;
        return false;
    }

    // 3. 일반 메일 발송 (임시 비밀번호 안내 등)
    public void sendMail(String to, String subject, String text) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(to);
        message.setSubject(subject);
        message.setText(text);
        mailSender.send(message);
    }
}