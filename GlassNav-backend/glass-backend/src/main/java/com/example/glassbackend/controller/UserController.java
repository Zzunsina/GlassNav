package com.example.glassbackend.controller;

import com.example.glassbackend.entity.User;
import com.example.glassbackend.repository.UserRepository;
import com.example.glassbackend.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.example.glassbackend.config.JwtUtil;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")

public class UserController {

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private UserService userService;

    @Autowired
    private UserRepository userRepository;

    // 회원가입 API (POST: http://localhost:8080/api/users/signup)
    @PostMapping("/signup")
    public ResponseEntity<String> signup(@RequestBody User user) {
        try {
            userService.signup(user); // 🌟 registerUser를 signup으로 변경
            return ResponseEntity.ok("회원가입이 완료되었습니다!");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("회원가입 실패: " + e.getMessage());
        }
    }

    // 로그인 API (POST: http://localhost:8080/api/users/login)
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody User loginUser) {
        if (!userService.login(loginUser.getUnm(), loginUser.getUpw())) {
            return ResponseEntity.badRequest().body("아이디 또는 비밀번호가 일치하지 않습니다.");
        }
        User user = userRepository.findByUnm(loginUser.getUnm());
        String token = jwtUtil.create(user.getUnm(), user.getUrol());
        return ResponseEntity.ok(Map.of(
                "token", token,
                "unm", user.getUnm(),
                "role", user.getUrol(),
                "message", user.getUnm() + "님 환영합니다!"
        ));
    }

    // 사용자 정보 조회 API (GET: http://localhost:8080/api/users/{unm})
    @GetMapping("/{unm}")
    public ResponseEntity<?> getUserInfo(@PathVariable String unm) {
        User user = userRepository.findByUnm(unm);
        if (user == null) {
            return ResponseEntity.badRequest().body("사용자를 찾을 수 없습니다.");
        }
        return ResponseEntity.ok(user);
    }

    // 아이디 찾기: 이메일 인증번호 확인과 조회를 한 번에 처리
    @PostMapping("/find-id")
    public ResponseEntity<?> findId(@RequestBody Map<String, String> req) {
        try {
            List<String> ids = userService.findMaskedIds(req.get("uemail"), req.get("code"));
            return ResponseEntity.ok(ids);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 비밀번호 재설정: 인증번호 확인 후 임시 비밀번호를 메일로 발송
    @PostMapping("/find-pw")
    public ResponseEntity<String> findPw(@RequestBody Map<String, String> req) {
        try {
            userService.resetPassword(req.get("unm"), req.get("uemail"), req.get("code"));
            return ResponseEntity.ok("임시 비밀번호를 이메일로 발송했습니다.");
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(500).body("메일 발송에 실패했습니다. 잠시 후 다시 시도해주세요.");
        }
    }

    // 비밀번호 변경 (로그인한 본인만, 토큰의 사용자 기준)
    @PostMapping("/change-password")
    public ResponseEntity<String> changePassword(@RequestBody Map<String, String> req,
                                                 @RequestAttribute("authUnm") String authUnm) {
        try {
            userService.changePassword(authUnm, req.get("currentPw"), req.get("newPw"));
            return ResponseEntity.ok("비밀번호가 변경되었습니다.");
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 마이페이지: 주소 변경
    @PutMapping("/me/address")
    public ResponseEntity<?> updateAddress(@RequestBody Map<String, String> req,
                                           @RequestAttribute("authUnm") String authUnm) {
        try {
            return ResponseEntity.ok(userService.updateAddress(authUnm,
                    req.get("uzipcode"), req.get("uaddress"), req.get("udetail")));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 마이페이지: 이메일 변경 (인증번호 확인 포함)
    @PostMapping("/me/email")
    public ResponseEntity<?> updateEmail(@RequestBody Map<String, String> req,
                                         @RequestAttribute("authUnm") String authUnm) {
        try {
            return ResponseEntity.ok(userService.updateEmail(authUnm, req.get("uemail"), req.get("code")));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 마이페이지: 휴대폰 변경 (인증번호 확인 포함)
    @PostMapping("/me/phone")
    public ResponseEntity<?> updatePhone(@RequestBody Map<String, String> req,
                                         @RequestAttribute("authUnm") String authUnm) {
        try {
            return ResponseEntity.ok(userService.updatePhone(authUnm, req.get("uphone"), req.get("code")));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}