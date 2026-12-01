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

    @Column(name = "upw", nullable = false, length = 255)
    private String upw; // 비밀번호

    @Column(name = "uemail", nullable = false, length = 100)
    private String uemail; // 이메일

    @Column(name = "u_created_at")
    private LocalDateTime u_created_at = LocalDateTime.now(); // 가입일
}