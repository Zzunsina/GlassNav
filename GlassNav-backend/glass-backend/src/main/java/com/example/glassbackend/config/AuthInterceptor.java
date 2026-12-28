package com.example.glassbackend.config;

import io.jsonwebtoken.Claims;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.io.IOException;

@Component
public class AuthInterceptor implements HandlerInterceptor {

    private final JwtUtil jwtUtil;

    public AuthInterceptor(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    @Override
    public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) throws IOException {
        String method = req.getMethod();
        String path = req.getRequestURI();

        if ("OPTIONS".equals(method) || !path.startsWith("/api/")) return true;
        if (isPublic(method, path)) return true;

        Claims claims = parseToken(req);
        if (claims == null) return deny(res, 401, "로그인이 필요합니다.");

        String unm = claims.getSubject();
        String role = claims.get("role", String.class);

        if (isAdminOnly(method, path) && !"ADMIN".equals(role)) {
            return deny(res, 403, "관리자만 사용할 수 있습니다.");
        }

        String owner = ownerOf(method, path, req);
        if (owner != null && !owner.equals(unm)) {
            return deny(res, 403, "본인 정보만 이용할 수 있습니다.");
        }

        req.setAttribute("authUnm", unm);
        req.setAttribute("authRole", role);
        return true;
    }

    private boolean isPublic(String m, String p) {
        if (p.startsWith("/api/auth/") || p.startsWith("/api/email/")) return true;
        if (m.equals("POST") && (p.equals("/api/users/signup") || p.equals("/api/users/login")
                || p.equals("/api/users/find-id") || p.equals("/api/users/find-pw"))) return true;
        if (m.equals("GET") && (p.startsWith("/api/glasses") || p.equals("/api/banners"))) return true;
        return false;
    }

    private boolean isAdminOnly(String m, String p) {
        if (p.startsWith("/api/upload")) return true;
        return !m.equals("GET") && (p.startsWith("/api/glasses") || p.startsWith("/api/banners"));
    }

    // 주소(또는 파라미터)에 들어 있는 사용자 이름. 본인 것만 허용해야 하는 API일 때만 값을 돌려준다.
    private String ownerOf(String m, String p, HttpServletRequest req) {
        if (m.equals("GET") && (p.startsWith("/api/cart/") || p.startsWith("/api/orders/") || p.startsWith("/api/users/"))) {
            return lastSegment(p);
        }
        if (p.startsWith("/api/payments/ready/")) return lastSegment(p);
        if (p.startsWith("/api/payments/cancel/")) {
            String u = req.getParameter("unm");
            return u == null ? "" : u;
        }
        return null;
    }

    private String lastSegment(String p) {
        return p.substring(p.lastIndexOf('/') + 1);
    }

    private Claims parseToken(HttpServletRequest req) {
        String h = req.getHeader("Authorization");
        if (h == null || !h.startsWith("Bearer ")) return null;
        return jwtUtil.parse(h.substring(7));
    }

    private boolean deny(HttpServletResponse res, int status, String msg) throws IOException {
        res.setStatus(status);
        res.setContentType("text/plain;charset=UTF-8");
        res.getWriter().write(msg);
        return false;
    }
}