package com.example.glassbackend.repository;

import com.example.glassbackend.entity.Banner;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BannerRepository extends JpaRepository<Banner, Long> {
    List<Banner> findAllByOrderByBsortAscBidAsc();
}