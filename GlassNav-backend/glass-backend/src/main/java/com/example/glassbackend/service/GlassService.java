package com.example.glassbackend.service;

import com.example.glassbackend.entity.Glass;
import com.example.glassbackend.repository.GlassRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class GlassService {

    @Autowired
    private GlassRepository glassRepository;

    public List<Glass> getAllGlasses() {
        return glassRepository.findAll();
    }

    public Glass saveGlass(Glass glass) {
        return glassRepository.save(glass);
    }

    // 단건 조회 메서드
    public Glass getGlassById(Long gid) {
        return glassRepository.findById(gid).orElse(null);
    }

    // 삭제 메서드
    public void deleteGlass(Long gid) {
        glassRepository.deleteById(gid);
    }
}