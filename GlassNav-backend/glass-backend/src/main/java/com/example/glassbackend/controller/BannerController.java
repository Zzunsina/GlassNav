package com.example.glassbackend.controller;

import com.example.glassbackend.entity.Banner;
import com.example.glassbackend.repository.BannerRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/banners")
public class BannerController {

    @Autowired
    private BannerRepository bannerRepository;

    @GetMapping
    public List<Banner> list() {
        return bannerRepository.findAllByOrderByBsortAscBidAsc();
    }

    @PostMapping
    public Banner create(@RequestBody Banner banner) {
        if (banner.getBsort() == null) {
            banner.setBsort((int) bannerRepository.count() + 1);
        }
        return bannerRepository.save(banner);
    }

    @PutMapping("/{bid}")
    public ResponseEntity<String> update(@PathVariable Long bid, @RequestBody Banner req) {
        Banner b = bannerRepository.findById(bid).orElse(null);
        if (b == null) {
            return ResponseEntity.badRequest().body("배너를 찾을 수 없습니다.");
        }
        b.setBimg(req.getBimg());
        b.setBtitle(req.getBtitle());
        b.setBsub(req.getBsub());
        b.setBcta(req.getBcta());
        b.setBaction(req.getBaction());
        b.setBsort(req.getBsort());
        bannerRepository.save(b);
        return ResponseEntity.ok("저장되었습니다.");
    }

    @DeleteMapping("/{bid}")
    public ResponseEntity<String> delete(@PathVariable Long bid) {
        if (!bannerRepository.existsById(bid)) {
            return ResponseEntity.badRequest().body("배너를 찾을 수 없습니다.");
        }
        bannerRepository.deleteById(bid);
        return ResponseEntity.ok("삭제되었습니다.");
    }
}