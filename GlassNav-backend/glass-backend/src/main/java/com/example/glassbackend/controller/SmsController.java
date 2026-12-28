package com.example.glassbackend.controller;

import com.example.glassbackend.service.PhoneAuthService;
import net.nurigo.sdk.NurigoApp;
import net.nurigo.sdk.message.model.Message;
import net.nurigo.sdk.message.request.SingleMessageSendingRequest;
import net.nurigo.sdk.message.service.DefaultMessageService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")

public class SmsController {

    private final DefaultMessageService messageService;
    private final String senderNumber;
    private final PhoneAuthService phoneAuthService;

    public SmsController(
            @Value("${coolsms.api.key}") String apiKey,
            @Value("${coolsms.api.secret}") String apiSecret,
            @Value("${coolsms.sender}") String senderNumber,
            PhoneAuthService phoneAuthService
    ) {
        this.messageService = NurigoApp.INSTANCE.initialize(apiKey, apiSecret, "https://api.coolsms.co.kr");
        this.senderNumber = senderNumber;
        this.phoneAuthService = phoneAuthService;
    }

    // 1. 인증번호 전송 API
    @PostMapping("/send-sms")
    public ResponseEntity<String> sendSms(@RequestBody Map<String, String> request) {
        String phone = PhoneAuthService.normalize(request.get("phone"));

        String authCode;
        try {
            authCode = phoneAuthService.issueCode(phone);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }

        Message message = new Message();
        message.setFrom(senderNumber);
        message.setTo(phone);
        message.setText("[Brilton] 본인확인 인증번호 [" + authCode + "]를 입력해주세요.");

        try {
            this.messageService.sendOne(new SingleMessageSendingRequest(message));
            return ResponseEntity.ok("인증번호가 전송되었습니다.");
        } catch (Exception e) {
            return ResponseEntity.status(500).body("문자 전송 실패: " + e.getMessage());
        }
    }

    // 2. 인증번호 확인 API (성공하면 가입용으로 인증 완료를 기억)
    @PostMapping("/verify-sms")
    public ResponseEntity<Boolean> verifySms(@RequestBody Map<String, String> request) {
        String phone = request.get("phone");
        boolean ok = phoneAuthService.verifyCode(phone, request.get("code"));
        if (ok) {
            phoneAuthService.markVerified(phone);
        }
        return ResponseEntity.ok(ok);
    }
}