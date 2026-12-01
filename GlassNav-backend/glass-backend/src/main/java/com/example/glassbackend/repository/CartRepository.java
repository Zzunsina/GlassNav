package com.example.glassbackend.repository;

import com.example.glassbackend.entity.Cart;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CartRepository extends JpaRepository<Cart, Long> {
    List<Cart> findByUnm(String unm);
}