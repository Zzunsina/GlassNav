package com.example.glassbackend.controller;

import net.nurigo.sdk.NurigoApp;
import net.nurigo.sdk.message.model.Message;
import net.nurigo.sdk.message.request.SingleMessageSendingRequest;
import net.nurigo.sdk.message.response.SingleMessageSentResponse;
import net.nurigo.sdk.message.service.DefaultMessageService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Random;

@RestController
@RequestMapping("/api/auth")

public class SmsController {

    private final DefaultMessageService messageService;
    private final String senderNumber;

    // 인증번호 임시 저장용 메모리 (실무에서는 Redis 등 사용 권장)
    private static final Map<String, String> verificationStorage = new HashMap<>();

    public SmsController(
            @Value("${coolsms.api.key}") String apiKey,
            @Value("${coolsms.api.secret}") String apiSecret,
            @Value("${coolsms.sender}") String senderNumber
    ) {
        // CoolSMS SDK 초기화
        this.messageService = NurigoApp.INSTANCE.initialize(apiKey, apiSecret, "https://api.coolsms.co.kr");
        this.senderNumber = senderNumber;
    }

    // 1. 인증번호 전송 API
    @PostMapping("/send-sms")
    public ResponseEntity<String> sendSms(@RequestBody Map<String, String> request) {
        String phone = request.get("phone");

        // 6자리 랜덤 인증번호 생성
        Random rand = new Random();
        StringBuilder numStr = new StringBuilder();
        for (int i = 0; i < 6; i++) {
            numStr.append(rand.nextInt(10));
        }
        String authCode = numStr.toString();

        // 메모리에 번호와 인증번호 매핑 저장 (유효시간 처리는 추후 고도화 가능)
        verificationStorage.put(phone, authCode);

        // 메시지 객체 생성
        Message message = new Message();
        message.setFrom(senderNumber);
        message.setTo(phone);
        message.setText("[Brilton] 본인확인 인증번호 [" + authCode + "]를 입력해주세요.");

        try {
            // 실제 문자 발송 요청
            SingleMessageSentResponse response = this.messageService.sendOne(new SingleMessageSendingRequest(message));
            return ResponseEntity.ok("인증번호가 전송되었습니다.");
        } catch (Exception e) {
            return ResponseEntity.status(500).body("문자 전송 실패: " + e.getMessage());
        }
    }

    // 2. 인증번호 확인 API
    @PostMapping("/verify-sms")
    public ResponseEntity<Boolean> verifySms(@RequestBody Map<String, String> request) {
        String phone = request.get("phone");
        String code = request.get("code");

        String savedCode = verificationStorage.get(phone);

        if (savedCode != null && savedCode.equals(code)) {
            verificationStorage.remove(phone); // 인증 완료 시 재사용 방지 삭제
            return ResponseEntity.ok(true);
        } else {
            return ResponseEntity.ok(false);
        }
    }
}