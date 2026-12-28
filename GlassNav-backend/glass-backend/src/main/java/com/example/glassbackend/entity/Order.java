package com.example.glassbackend.entity;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "orders")
@Data
public class Order {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long oid;

    private String unm;
    private Long gid;
    private String oreceiver;
    private String ophone;
    private String oaddress;
    private String ozipcode;   // 우편번호
    private String odetail;    // 나머지 주소
    @Column(length = 100)
    private String omemo;      // 배송 메모
    private String ono;      // 주문번호 (한 번의 결제에 묶인 주문들이 같은 값)
    private Long oprice;     // 주문 당시 가격
    private String ostatus;  // PENDING(결제 대기) / PAID(결제 완료)
    private String opaykey;  // 토스 paymentKey
}