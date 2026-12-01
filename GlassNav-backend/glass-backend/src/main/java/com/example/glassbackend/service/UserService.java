package com.example.glassbackend.service;

import com.example.glassbackend.entity.User;
import com.example.glassbackend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    // 1. 회원가입 메서드 (비밀번호 암호화 적용)
    public void signup(User user) {
        // 사용자가 입력한 평문 비밀번호를 암호화
        String encodedPassword = passwordEncoder.encode(user.getUpw());
        user.setUpw(encodedPassword);

        // DB에 저장
        userRepository.save(user);
    }

    // 2. 로그인 검증 메서드 (평문과 암호화된 비밀번호 대조)
    public boolean login(String unm, String rawPassword) {
        User user = userRepository.findByUnm(unm);
        if (user == null) {
            return false;
        }
        // 입력된 비밀번호와 DB의 암호화된 비밀번호가 일치하는지 확인
        return passwordEncoder.matches(rawPassword, user.getUpw());
    }
}