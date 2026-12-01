package com.example.glassbackend.controller;

import com.example.glassbackend.entity.Glass;
import com.example.glassbackend.service.GlassService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/glasses")

public class GlassController {

    @Autowired
    private GlassService glassService;

    // 안경 상품 목록 조회 API
    @GetMapping
    public List<Glass> getAllGlasses() {
        return glassService.getAllGlasses();
    }

    // 안경 상품 등록 API
    @PostMapping
    public Glass createGlass(@RequestBody Glass glass) {
        return glassService.saveGlass(glass);
    }

    // 상품 수정 API
    @PutMapping("/{gid}")
    public ResponseEntity<String> updateGlass(@PathVariable Long gid, @RequestBody Glass updatedGlass) {
        Glass glass = glassService.getGlassById(gid);
        if (glass == null) {
            return ResponseEntity.badRequest().body("해당 상품을 찾을 수 없습니다.");
        }

        glass.setGnm(updatedGlass.getGnm());
        glass.setGpr(updatedGlass.getGpr());
        glass.setGimg(updatedGlass.getGimg());
        glass.setGdesc(updatedGlass.getGdesc());
        glass.setGmaterial(updatedGlass.getGmaterial());
        glass.setGshape(updatedGlass.getGshape());
        glass.setGwidth(updatedGlass.getGwidth());
        glass.setGlens(updatedGlass.getGlens());
        glass.setGbridge(updatedGlass.getGbridge());
        glass.setGtemple(updatedGlass.getGtemple());

        glassService.saveGlass(glass);
        return ResponseEntity.ok("상품이 수정되었습니다!");
    }

    // 상품 삭제 API
    @DeleteMapping("/{gid}")
    public ResponseEntity<String> deleteGlass(@PathVariable Long gid) {
        Glass glass = glassService.getGlassById(gid);
        if (glass == null) {
            return ResponseEntity.badRequest().body("해당 상품을 찾을 수 없습니다.");
        }

        glassService.deleteGlass(gid);
        return ResponseEntity.ok("상품이 삭제되었습니다.");
    }
}