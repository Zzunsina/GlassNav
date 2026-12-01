package com.example.glassbackend.entity;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "carts")
@Data
public class Cart {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long cid;

    private String unm; // 로그인한 유저 아이디
    private Long gid;   // 안경 상품 ID
}