package com.example.glassbackend.repository;

import com.example.glassbackend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserRepository extends JpaRepository<User, Long> {
    // 나중에 아이디로 회원을 찾는 기능을 쉽게 쓰기 위해 추가해 줍니다.
    User findByUnm(String unm);
    List<User> findByUemail(String uemail);
}