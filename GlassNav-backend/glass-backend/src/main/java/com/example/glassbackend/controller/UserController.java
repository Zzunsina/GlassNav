package com.example.glassbackend.controller;

import com.example.glassbackend.entity.User;
import com.example.glassbackend.repository.UserRepository;
import com.example.glassbackend.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")

public class UserController {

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
    public ResponseEntity<String> login(@RequestBody User loginUser) {
        // 1. 아이디로 회원 찾기
        User user = userRepository.findByUnm(loginUser.getUnm());

        // 2. 회원이 없거나 비밀번호가 틀린 경우
        if (user == null || !user.getUpw().equals(loginUser.getUpw())) {
            return ResponseEntity.badRequest().body("아이디 또는 비밀번호가 일치하지 않습니다.");
        }

        // 3. 로그인 성공
        return ResponseEntity.ok(user.getUnm() + "님 환영합니다!");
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
}