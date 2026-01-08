package com.lms.api.controller;

import com.lms.api.entity.User;
import com.lms.api.repository.UserRepository;
import com.lms.api.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;

    @PostMapping("/signup")
    public ResponseEntity<?> signup(@RequestBody Map<String, String> request) {
        String username = request.get("username");
        String password = request.get("password");
        String email = request.get("email");
        String role = request.getOrDefault("role", "ROLE_STUDENT");

        if (userRepository.findByUsername(username).isPresent()) {
            return ResponseEntity.badRequest().body("이미 존재하는 아이디입니다.");
        }
        if (email != null && userRepository.findByEmail(email).isPresent()) {
            return ResponseEntity.badRequest().body("이미 사용 중인 이메일입니다.");
        }

        User user = User.builder()
                .username(username)
                .password(passwordEncoder.encode(password))
                .email(email)
                .role(role)
                .approved(role.equals("ROLE_STUDENT"))
                .build();

        userRepository.save(user);
        String message = role.equals("ROLE_INSTRUCTOR") ? "회원가입 신청이 완료되었습니다. 관리자 승인 후 이용 가능합니다." : "회원가입이 완료되었습니다.";
        return ResponseEntity.ok(message);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> request) {
        String username = request.get("username");
        String password = request.get("password");

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));

        if (!passwordEncoder.matches(password, user.getPassword())) {
            return ResponseEntity.status(401).body("아이디 또는 비밀번호가 올바르지 않습니다.");
        }

        if (!user.isApproved()) {
            return ResponseEntity.status(401).body("승인 대기 중인 계정입니다. 관리자에게 문의하세요.");
        }

        String token = tokenProvider.createToken(username, user.getRole());
        return ResponseEntity.ok(Map.of("token", token, "role", user.getRole()));
    }
}
