package com.example.calendar.web;

import com.example.calendar.model.User;
import com.example.calendar.repo.UserRepository;
import com.example.calendar.security.JwtUtil;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtUtil jwt;

    public AuthController(UserRepository users, PasswordEncoder encoder, JwtUtil jwt) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    public record Credentials(String username, String password) {}

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Credentials c) {
        if (c.username == null || c.username.trim().length() < 3) {
            return ResponseEntity.badRequest().body(Map.of("error", "用户名至少 3 个字符"));
        }
        if (c.password == null || c.password.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("error", "密码至少 6 位"));
        }
        if (users.existsByUsername(c.username.trim())) {
            return ResponseEntity.badRequest().body(Map.of("error", "用户名已被占用"));
        }
        User u = new User();
        u.setUsername(c.username.trim());
        u.setPasswordHash(encoder.encode(c.password));
        users.save(u);
        return ResponseEntity.ok(Map.of(
                "token", jwt.generate(u.getId(), u.getUsername()),
                "username", u.getUsername()
        ));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Credentials c) {
        if (c.username == null || c.password == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "缺少用户名或密码"));
        }
        var opt = users.findByUsername(c.username.trim());
        if (opt.isEmpty() || !encoder.matches(c.password, opt.get().getPasswordHash())) {
            return ResponseEntity.status(401).body(Map.of("error", "用户名或密码错误"));
        }
        User u = opt.get();
        return ResponseEntity.ok(Map.of(
                "token", jwt.generate(u.getId(), u.getUsername()),
                "username", u.getUsername()
        ));
    }
}
