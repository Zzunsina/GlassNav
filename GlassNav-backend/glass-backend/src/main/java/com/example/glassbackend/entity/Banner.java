package com.example.glassbackend.entity;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "banners")
@Data
public class Banner {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long bid;

    private String bimg;      // 이미지 경로 (/images/파일명)
    private String btitle;    // 큰 문구
    private String bsub;      // 작은 문구
    private String bcta;      // 버튼 글자
    private String baction;   // fitting(피팅존 열기) / collection(상품 목록으로)
    private Integer bsort;    // 표시 순서
}