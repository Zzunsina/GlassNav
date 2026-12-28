package com.example.glassbackend.service;

import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class PhoneAuthService {

    private static final long CODE_EXPIRE_MS = 5 * 60 * 1000;
    private static final long VERIFIED_EXPIRE_MS = 10 * 60 * 1000;
    private static final int MAX_ATTEMPTS = 5;
    private static final SecureRandom RANDOM = new SecureRandom();

    private static class Entry {
        final String code;
        final long expiresAt;
        int attempts = 0;

        Entry(String code, long expiresAt) {
            this.code = code;
            this.expiresAt = expiresAt;
        }
    }

    private final Map<String, Entry> codes = new ConcurrentHashMap<>();
    private final Map<String, Long> verified = new ConcurrentHashMap<>();

    // 숫자만 남긴다 (010-1234-5678 -> 01012345678)
    public static String normalize(String phone) {
        return phone == null ? "" : phone.replaceAll("\\D", "");
    }

    public String issueCode(String phone) {
        String key = normalize(phone);
        if (!key.matches("^01[016789]\\d{7,8}$")) {
            throw new IllegalArgumentException("올바른 휴대폰 번호가 아닙니다.");
        }
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 6; i++) sb.append(RANDOM.nextInt(10));
        codes.put(key, new Entry(sb.toString(), System.currentTimeMillis() + CODE_EXPIRE_MS));
        verified.remove(key);
        return sb.toString();
    }

    // 인증번호 확인 (성공하면 번호는 삭제)
    public synchronized boolean verifyCode(String phone, String code) {
        String key = normalize(phone);
        Entry e = codes.get(key);
        if (e == null || code == null) return false;
        if (System.currentTimeMillis() > e.expiresAt || e.attempts >= MAX_ATTEMPTS) {
            codes.remove(key);
            return false;
        }
        if (e.code.equals(code)) {
            codes.remove(key);
            return true;
        }
        e.attempts++;
        return false;
    }

    // 회원가입용: 인증된 번호로 기억해 둔다
    public void markVerified(String phone) {
        verified.put(normalize(phone), System.currentTimeMillis() + VERIFIED_EXPIRE_MS);
    }

    // 가입 요청 때 한 번만 사용
    public boolean consumeVerified(String phone) {
        Long exp = verified.remove(normalize(phone));
        return exp != null && System.currentTimeMillis() <= exp;
    }
}