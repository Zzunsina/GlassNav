package com.example.glassbackend.service;

import com.example.glassbackend.entity.User;
import com.example.glassbackend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EmailService emailService;

    @Autowired
    private PhoneAuthService phoneAuthService;

    private static final String UNM_REGEX = "^[a-z0-9]{4,12}$";
    private static final String PW_REGEX = "^(?=.*[a-zA-Z])(?=.*\\d)(?=.*[!@#$%^&*])[A-Za-z\\d!@#$%^&*]{8,20}$";
    private static final String NAME_REGEX = "^[가-힣a-zA-Z]{2,20}$";
    private static final String BIRTH_REGEX = "^(19[0-9][0-9]|20\\d\\d)(0[1-9]|1[0-2])(0[1-9]|[12]\\d|3[01])$";
    private static final String PHONE_REGEX = "^01[016789]\\d{7,8}$";
    private static final String EMAIL_REGEX = "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$";

    // 1. 회원가입 (서버에서도 모든 항목 검증, 권한은 USER로 고정)
    public void signup(User user) {
        if (user.getUnm() == null || !user.getUnm().matches(UNM_REGEX))
            throw new IllegalArgumentException("아이디는 영문 소문자와 숫자 4~12자리여야 합니다.");
        if (user.getUpw() == null || !user.getUpw().matches(PW_REGEX))
            throw new IllegalArgumentException("비밀번호는 영문, 숫자, 특수문자(!@#$%^&*) 포함 8~20자리여야 합니다.");
        if (user.getUname() == null || !user.getUname().matches(NAME_REGEX))
            throw new IllegalArgumentException("올바른 이름을 입력해주세요.");
        if (user.getUbirth() == null || !user.getUbirth().matches(BIRTH_REGEX))
            throw new IllegalArgumentException("생년월일 8자리를 정확히 입력해주세요.");
        if (user.getUemail() == null || !user.getUemail().matches(EMAIL_REGEX))
            throw new IllegalArgumentException("올바른 이메일 주소가 아닙니다.");
        if (isBlank(user.getUzipcode()) || isBlank(user.getUaddress()))
            throw new IllegalArgumentException("주소를 검색해서 선택해주세요.");
        if (user.getUdetail() != null && user.getUdetail().length() > 100)
            throw new IllegalArgumentException("상세 주소는 100자 이내로 입력해주세요.");

        String phone = PhoneAuthService.normalize(user.getUphone());
        if (!phone.matches(PHONE_REGEX))
            throw new IllegalArgumentException("올바른 휴대폰 번호가 아닙니다.");

        if (userRepository.findByUnm(user.getUnm()) != null)
            throw new IllegalArgumentException("이미 사용 중인 아이디입니다.");

        // 모든 검사를 통과한 뒤에 휴대폰 인증 기록을 사용한다
        if (!phoneAuthService.consumeVerified(phone))
            throw new IllegalArgumentException("휴대폰 인증을 완료해주세요.");

        user.setUid(null);
        user.setUrol("USER");
        user.setUphone(phone);
        user.setUdetail(user.getUdetail() == null ? "" : user.getUdetail().trim());
        user.setUpw(passwordEncoder.encode(user.getUpw()));
        userRepository.save(user);
    }

    private boolean isBlank(String s) {
        return s == null || s.isBlank();
    }

    // 2. 로그인 검증 (기존 평문 계정은 로그인 성공 시 자동으로 암호화로 전환)
    public boolean login(String unm, String rawPassword) {
        User user = userRepository.findByUnm(unm);
        if (user == null || rawPassword == null) {
            return false;
        }
        String stored = user.getUpw();
        if (stored.startsWith("$2")) {
            return passwordEncoder.matches(rawPassword, stored);
        }
        if (stored.equals(rawPassword)) {
            user.setUpw(passwordEncoder.encode(rawPassword));
            userRepository.save(user);
            return true;
        }
        return false;
    }

    // 아이디 찾기: 인증번호 확인 후, 가려진 아이디 목록 반환
    public List<String> findMaskedIds(String email, String code) {
        if (!emailService.verifyCode(email, code)) {
            throw new IllegalArgumentException("인증번호가 일치하지 않거나 만료되었습니다.");
        }
        List<User> users = userRepository.findByUemail(email);
        if (users.isEmpty()) {
            throw new IllegalArgumentException("해당 이메일로 가입된 아이디가 없습니다.");
        }
        return users.stream()
                .filter(u -> !"ADMIN".equals(u.getUrol()))
                .map(u -> mask(u.getUnm()))
                .toList();
    }

    // 비밀번호 재설정: 인증번호 + 아이디·이메일 일치 확인 후 임시 비밀번호 발송
    public void resetPassword(String unm, String email, String code) {
        if (!emailService.verifyCode(email, code)) {
            throw new IllegalArgumentException("인증번호가 일치하지 않거나 만료되었습니다.");
        }
        User user = userRepository.findByUnm(unm);
        if (user == null || user.getUemail() == null || !user.getUemail().equalsIgnoreCase(email)) {
            throw new IllegalArgumentException("아이디와 이메일이 일치하는 계정이 없습니다.");
        }
        String temp = generateTempPassword();
        // 메일이 먼저 나가야 비밀번호를 바꾼다 (메일 실패 시 기존 비밀번호 유지)
        emailService.sendMail(email, "[Brilton] 임시 비밀번호 안내",
                "임시 비밀번호는 [" + temp + "] 입니다. 로그인 후 반드시 변경해주세요.");
        user.setUpw(passwordEncoder.encode(temp));
        userRepository.save(user);
    }

    private String mask(String s) {
        if (s.length() <= 3) return s.charAt(0) + "*".repeat(s.length() - 1);
        return s.substring(0, 2) + "*".repeat(s.length() - 3) + s.substring(s.length() - 1);
    }

    // 가입 규칙(영문+숫자+특수문자 8~20자)을 만족하는 12자리 임시 비밀번호
    private String generateTempPassword() {
        String letters = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
        String digits = "23456789";
        String specials = "!@#$%^&*";
        String all = letters + digits + specials;
        SecureRandom r = new SecureRandom();

        List<Character> chars = new ArrayList<>();
        chars.add(letters.charAt(r.nextInt(letters.length())));
        chars.add(digits.charAt(r.nextInt(digits.length())));
        chars.add(specials.charAt(r.nextInt(specials.length())));
        while (chars.size() < 12) {
            chars.add(all.charAt(r.nextInt(all.length())));
        }
        Collections.shuffle(chars, r);

        StringBuilder sb = new StringBuilder();
        for (char c : chars) sb.append(c);
        return sb.toString();
    }

    // 비밀번호 변경: 현재 비밀번호 확인 후 새 비밀번호 저장
    public void changePassword(String unm, String currentPw, String newPw) {
        User user = userRepository.findByUnm(unm);
        if (user == null) {
            throw new IllegalArgumentException("사용자를 찾을 수 없습니다.");
        }
        if (currentPw == null || !passwordEncoder.matches(currentPw, user.getUpw())) {
            throw new IllegalArgumentException("현재 비밀번호가 일치하지 않습니다.");
        }
        if (newPw == null || !newPw.matches("^(?=.*[a-zA-Z])(?=.*\\d)(?=.*[!@#$%^&*])[A-Za-z\\d!@#$%^&*]{8,20}$")) {
            throw new IllegalArgumentException("새 비밀번호는 영문, 숫자, 특수문자(!@#$%^&*)를 포함한 8~20자리여야 합니다.");
        }
        if (passwordEncoder.matches(newPw, user.getUpw())) {
            throw new IllegalArgumentException("현재 비밀번호와 다른 비밀번호를 입력해주세요.");
        }
        user.setUpw(passwordEncoder.encode(newPw));
        userRepository.save(user);
    }

    // 주소 변경 (우편번호 검색으로 선택한 값 + 상세 주소)
    public User updateAddress(String unm, String zipcode, String address, String detail) {
        User user = findUserOrThrow(unm);
        if (isBlank(zipcode) || isBlank(address))
            throw new IllegalArgumentException("주소를 검색해서 선택해주세요.");
        if (detail != null && detail.length() > 100)
            throw new IllegalArgumentException("상세 주소는 100자 이내로 입력해주세요.");
        user.setUzipcode(zipcode.trim());
        user.setUaddress(address.trim());
        user.setUdetail(detail == null ? "" : detail.trim());
        return userRepository.save(user);
    }

    // 이메일 변경 (새 이메일로 받은 인증번호 확인 필수)
    public User updateEmail(String unm, String email, String code) {
        User user = findUserOrThrow(unm);
        if (email == null || !email.matches(EMAIL_REGEX))
            throw new IllegalArgumentException("올바른 이메일 주소가 아닙니다.");
        if (!emailService.verifyCode(email, code))
            throw new IllegalArgumentException("인증번호가 일치하지 않거나 만료되었습니다.");
        user.setUemail(email);
        return userRepository.save(user);
    }

    // 휴대폰 변경 (새 번호로 받은 인증번호 확인 필수)
    public User updatePhone(String unm, String rawPhone, String code) {
        User user = findUserOrThrow(unm);
        String phone = PhoneAuthService.normalize(rawPhone);
        if (!phone.matches(PHONE_REGEX))
            throw new IllegalArgumentException("올바른 휴대폰 번호가 아닙니다.");
        if (!phoneAuthService.verifyCode(phone, code))
            throw new IllegalArgumentException("인증번호가 일치하지 않거나 만료되었습니다.");
        user.setUphone(phone);
        return userRepository.save(user);
    }

    private User findUserOrThrow(String unm) {
        User user = userRepository.findByUnm(unm);
        if (user == null) throw new IllegalArgumentException("사용자를 찾을 수 없습니다.");
        return user;
    }
}