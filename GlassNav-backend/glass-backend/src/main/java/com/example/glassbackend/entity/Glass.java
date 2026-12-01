package com.example.glassbackend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDateTime;

@Entity
@Table(name = "glasses")
@Getter @Setter
public class Glass {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "gid")
    private Long gid; // 안경 고유 번호

    @Column(name = "gnm", nullable = false, length = 100)
    private String gnm; // 안경 이름

    @Column(name = "gpr", nullable = false)
    private Integer gpr; // 안경 가격

    @Column(name = "gimg", length = 1000)
    private String gimg;

    @Column(name = "gdesc", columnDefinition = "TEXT")
    private String gdesc; // 안경 설명

    @Column(name = "g_created_at")
    private LocalDateTime g_created_at = LocalDateTime.now(); // 상품 등록일

    @Column(name = "gmaterial", length = 50)
    private String gmaterial; // 소재 (예: Acetate, Metal, Titanium)

    @Column(length = 20)
    private String gshape;   // round, oval, square, wellington, halfrim, oversize

    private Integer gwidth;   // 프레임 가로 폭(mm)
    private Integer glens;     // 렌즈 폭
    private Integer gbridge;   // 브릿지
    private Integer gtemple;   // 다리 길이
}