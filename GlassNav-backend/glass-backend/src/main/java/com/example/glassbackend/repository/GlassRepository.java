package com.example.glassbackend.repository;

import com.example.glassbackend.entity.Glass;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GlassRepository extends JpaRepository<Glass, Long> {
    // 기본적인 CRUD(저장, 조회, 수정, 삭제) 기능이 JpaRepository에 기본으로 포함되어 있습니다.
}