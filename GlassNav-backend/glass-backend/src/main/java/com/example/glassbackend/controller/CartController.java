package com.example.glassbackend.controller;

import com.example.glassbackend.entity.Cart;
import com.example.glassbackend.repository.CartRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/cart")

public class CartController {

    @Autowired
    private CartRepository cartRepository;

    // 장바구니 담기
    @PostMapping
    public ResponseEntity<String> addToCart(@RequestBody Cart cart,
                                            @RequestAttribute("authUnm") String authUnm) {
        cart.setUnm(authUnm);   // 요청 본문의 unm은 무시하고 토큰의 사용자로 고정
        cartRepository.save(cart);
        return ResponseEntity.ok("장바구니에 담겼습니다!");
    }

    // 유저별 장바구니 목록 조회
    @GetMapping("/{unm}")
    public ResponseEntity<List<Cart>> getCart(@PathVariable String unm) {
        List<Cart> cartList = cartRepository.findByUnm(unm);
        return ResponseEntity.ok(cartList);
    }

    // 장바구니 항목 삭제
    @DeleteMapping("/{cid}")
    public ResponseEntity<String> deleteCartItem(@PathVariable Long cid,
                                                 @RequestAttribute("authUnm") String authUnm) {
        Cart cart = cartRepository.findById(cid).orElse(null);
        if (cart == null || !authUnm.equals(cart.getUnm())) {
            return ResponseEntity.badRequest().body("삭제할 수 없는 항목입니다.");
        }
        cartRepository.deleteById(cid);
        return ResponseEntity.ok("장바구니에서 삭제되었습니다.");
    }
}