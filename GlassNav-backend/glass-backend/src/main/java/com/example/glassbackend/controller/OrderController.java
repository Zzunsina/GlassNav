package com.example.glassbackend.controller;

import com.example.glassbackend.entity.Cart;
import com.example.glassbackend.entity.Order;
import com.example.glassbackend.repository.CartRepository;
import com.example.glassbackend.repository.OrderRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")

public class OrderController {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private CartRepository cartRepository;



    // 주문 내역 조회
    @GetMapping("/{unm}")
    public ResponseEntity<List<Order>> getOrders(@PathVariable String unm) {
        List<Order> orders = orderRepository.findByUnmAndOstatus(unm, "PAID");
        return ResponseEntity.ok(orders);
    }
    
}