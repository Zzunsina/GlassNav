package com.example.glassbackend.repository;

import com.example.glassbackend.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByUnm(String unm);
    List<Order> findByOno(String ono);
    List<Order> findByUnmAndOstatus(String unm, String ostatus);
}