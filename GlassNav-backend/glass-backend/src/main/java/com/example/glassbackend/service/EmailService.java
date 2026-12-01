package com.example.glassbackend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;
import java.util.Random;

@Service
public class EmailService {

    @Autowired
    private JavaMailSender mailSender;

    // 이메일별 인증번호 임시 저장소 (실무에서는 Redis 등 활용 권장)
    private static final Map<String, String> emailAuthStorage = new HashMap<>();

    // 1. 인증 메일 발송
    public String sendAuthCode(String email) {
        Random rand = new Random();
        StringBuilder numStr = new StringBuilder();
        for (int i = 0; i < 6; i++) {
            numStr.append(rand.nextInt(10));
        }
        String authCode = numStr.toString();

        emailAuthStorage.put(email, authCode);

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(email);
            message.setSubject("[Brilton] 본인인증 안내 메일");
            message.setText("요청하신 본인인증 번호는 [" + authCode + "] 입니다. 화면에 입력해주세요.");
            mailSender.send(message);
            return "인증번호가 이메일로 전송되었습니다.";
        } catch (Exception e) {
            throw new RuntimeException("이메일 전송 실패: " + e.getMessage());
        }
    }

    // 2. 인증번호 검증
    public boolean verifyCode(String email, String code) {
        String savedCode = emailAuthStorage.get(email);
        if (savedCode != null && savedCode.equals(code)) {
            emailAuthStorage.remove(email); // 인증 성공 시 재사용 방지 삭제
            return true;
        }
        return false;
    }
}