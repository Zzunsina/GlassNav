package com.example.glassbackend.controller;

import com.example.glassbackend.entity.Cart;
import com.example.glassbackend.entity.Glass;
import com.example.glassbackend.entity.Order;
import com.example.glassbackend.repository.CartRepository;
import com.example.glassbackend.repository.OrderRepository;
import com.example.glassbackend.service.GlassService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    @Autowired private OrderRepository orderRepository;
    @Autowired private CartRepository cartRepository;
    @Autowired private GlassService glassService;

    @Value("${toss.secret-key}")
    private String tossSecretKey;

    // 배송 정보 검증: 문제가 있으면 오류 메시지, 없으면 null
    private String validateShipping(Order s) {
        if (s == null) return "배송 정보가 없습니다.";
        if (isBlank(s.getOreceiver()) || s.getOreceiver().trim().length() > 20)
            return "수령인 이름을 확인해 주세요. (20자 이내)";
        if (isBlank(s.getOphone()) || !s.getOphone().trim().matches("01[016789]-\\d{3,4}-\\d{4}"))
            return "연락처를 010-0000-0000 형식으로 입력해 주세요.";
        if (isBlank(s.getOzipcode()) || isBlank(s.getOaddress()))
            return "배송지 주소를 입력해 주세요.";
        if (s.getOdetail() != null && s.getOdetail().trim().length() > 60)
            return "나머지 주소는 60자 이내로 입력해 주세요.";
        if (s.getOmemo() != null && s.getOmemo().trim().length() > 100)
            return "배송 메모는 100자 이내로 입력해 주세요.";
        return null;
    }

    private boolean isBlank(String v) {
        return v == null || v.trim().isEmpty();
    }

    // 앞뒤 공백 제거, 빈 값은 null
    private String clean(String v) {
        return (v == null || v.trim().isEmpty()) ? null : v.trim();
    }
    // 1) 결제 준비: 장바구니 → 결제 대기(PENDING) 주문. 금액은 서버가 DB 가격으로 계산
    @PostMapping("/ready/{unm}")
    public ResponseEntity<?> ready(@PathVariable String unm, @RequestBody Order shipping) {
        String shippingError = validateShipping(shipping);
        if (shippingError != null) {
            return ResponseEntity.badRequest().body(shippingError);
        }

        List<Cart> cartItems = cartRepository.findByUnm(unm);
        if (cartItems.isEmpty()) {
            return ResponseEntity.badRequest().body("장바구니가 비어 있습니다.");
        }

        // 결제하지 않고 나간 이전 대기 주문은 정리
        orderRepository.deleteAll(orderRepository.findByUnmAndOstatus(unm, "PENDING"));

        String ono = "BRL-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 6);
        long total = 0;
        String firstName = "BRILTON 주문";

        for (Cart c : cartItems) {
            Glass g = glassService.getGlassById(c.getGid());
            if (g == null) {
                return ResponseEntity.badRequest().body("삭제된 상품이 장바구니에 있습니다.");
            }
            long price = g.getGpr();   // gpr 타입이 Integer/Long이라고 가정 (Double이면 Math.round로 바꾸세요)
            if (total == 0) firstName = g.getGnm();

            Order o = new Order();
            o.setUnm(unm);
            o.setGid(c.getGid());
            o.setOreceiver(clean(shipping.getOreceiver()));
            o.setOphone(clean(shipping.getOphone()));
            o.setOzipcode(clean(shipping.getOzipcode()));
            o.setOaddress(clean(shipping.getOaddress()));
            o.setOdetail(clean(shipping.getOdetail()));
            o.setOmemo(clean(shipping.getOmemo()));
            o.setOno(ono);
            o.setOprice(price);
            o.setOstatus("PENDING");
            orderRepository.save(o);
            total += price;
        }

        String orderName = (firstName.length() > 60 ? firstName.substring(0, 60) : firstName)
                + (cartItems.size() > 1 ? " 외 " + (cartItems.size() - 1) + "건" : "");

        Map<String, Object> res = new HashMap<>();
        res.put("ono", ono);
        res.put("amount", total);
        res.put("orderName", orderName);
        return ResponseEntity.ok(res);
    }

    // 2) 결제 승인: 금액 검증 → 토스 승인 → 주문 확정
    @PostMapping("/confirm")
    public ResponseEntity<String> confirm(@RequestBody Map<String, Object> body) {
        String paymentKey = String.valueOf(body.get("paymentKey"));
        String ono = String.valueOf(body.get("orderId"));
        long amount = Long.parseLong(String.valueOf(body.get("amount")));

        List<Order> orders = orderRepository.findByOno(ono);
        if (orders.isEmpty()) {
            return ResponseEntity.badRequest().body("주문을 찾을 수 없습니다.");
        }
        if ("PAID".equals(orders.get(0).getOstatus())) {
            return ResponseEntity.ok("이미 결제가 완료된 주문입니다.");   // 새로고침 중복 방지
        }

        // 화면에서 받은 금액을 믿지 않고 DB 금액과 비교
        long expected = orders.stream().mapToLong(Order::getOprice).sum();
        if (expected != amount) {
            return ResponseEntity.badRequest().body("결제 금액이 주문 금액과 일치하지 않습니다.");
        }

        HttpHeaders headers = new HttpHeaders();
        headers.setBasicAuth(tossSecretKey, "");   // 시크릿 키 + ":" 를 Base64로 인코딩
        headers.setContentType(MediaType.APPLICATION_JSON);

        Map<String, Object> req = new HashMap<>();
        req.put("paymentKey", paymentKey);
        req.put("orderId", ono);
        req.put("amount", amount);

        try {
            new RestTemplate().postForEntity(
                    "https://api.tosspayments.com/v1/payments/confirm",
                    new HttpEntity<>(req, headers), String.class);
        } catch (HttpStatusCodeException e) {
            return ResponseEntity.badRequest().body("결제 승인 실패: " + e.getResponseBodyAsString());
        }

        for (Order o : orders) {
            o.setOstatus("PAID");
            o.setOpaykey(paymentKey);
        }
        orderRepository.saveAll(orders);
        cartRepository.deleteAll(cartRepository.findByUnm(orders.get(0).getUnm()));

        return ResponseEntity.ok("결제가 완료되었습니다!");
    }

    // 3) 주문 취소(환불): 상품 한 건 단위 부분 취소
    @PostMapping("/cancel/{oid}")
    public ResponseEntity<String> cancel(@PathVariable Long oid, @RequestParam String unm) {
        Order o = orderRepository.findById(oid).orElse(null);
        if (o == null) {
            return ResponseEntity.badRequest().body("해당 주문 내역을 찾을 수 없습니다.");
        }
        if (!o.getUnm().equals(unm)) {
            return ResponseEntity.badRequest().body("본인의 주문만 취소할 수 있습니다.");
        }
        if (!"PAID".equals(o.getOstatus())) {
            return ResponseEntity.badRequest().body("취소할 수 없는 주문입니다.");
        }

        // 결제 연동 이전의 옛 주문(결제 정보 없음)은 환불 없이 상태만 변경
        if (o.getOpaykey() == null || o.getOprice() == null) {
            o.setOstatus("CANCELED");
            orderRepository.save(o);
            return ResponseEntity.ok("주문이 취소되었습니다. (결제 내역이 없는 주문)");
        }

        HttpHeaders headers = new HttpHeaders();
        headers.setBasicAuth(tossSecretKey, "");
        headers.setContentType(MediaType.APPLICATION_JSON);

        Map<String, Object> req = new HashMap<>();
        req.put("cancelReason", "고객 요청");
        req.put("cancelAmount", o.getOprice());   // 이 상품 금액만 부분 환불

        try {
            new RestTemplate().postForEntity(
                    "https://api.tosspayments.com/v1/payments/" + o.getOpaykey() + "/cancel",
                    new HttpEntity<>(req, headers), String.class);
        } catch (HttpStatusCodeException e) {
            return ResponseEntity.badRequest().body("환불 실패: " + e.getResponseBodyAsString());
        }

        o.setOstatus("CANCELED");
        orderRepository.save(o);
        return ResponseEntity.ok("주문이 취소되고 ₩" + String.format("%,d", o.getOprice()) + " 환불되었습니다.");
    }
}