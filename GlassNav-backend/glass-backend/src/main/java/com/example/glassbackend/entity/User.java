package com.example.glassbackend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDateTime;
import com.fasterxml.jackson.annotation.JsonProperty;

@Entity
@Table(name = "users")
@Getter @Setter
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "uid")
    private Long uid; // 회원 고유 번호

    @Column(nullable = false)
    private String urol = "USER"; // 기본값 'USER', 관리자는 'ADMIN'

    @Column(name = "unm", nullable = false, unique = true, length = 50)
    private String unm; // 회원 아이디

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @Column(name = "upw", nullable = false, length = 255)
    private String upw; // 비밀번호

    @Column(name = "uemail", nullable = false, length = 100)
    private String uemail; // 이메일

    @Column(name = "uname", length = 50)
    private String uname;      // 이름

    @Column(name = "ubirth", length = 8)
    private String ubirth;     // 생년월일 8자리

    @Column(name = "uphone", length = 20)
    private String uphone;     // 휴대폰(숫자만)

    @Column(name = "uzipcode", length = 10)
    private String uzipcode;   // 우편번호

    @Column(name = "uaddress", length = 255)
    private String uaddress;   // 기본 주소

    @Column(name = "udetail", length = 100)
    private String udetail;    // 상세 주소

    @Column(name = "u_created_at")
    private LocalDateTime u_created_at = LocalDateTime.now(); // 가입일
}