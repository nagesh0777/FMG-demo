package com.app.controller;

import com.app.entity.User;
import com.app.repository.UserRepository;
import com.app.service.AuditService;
import com.app.service.JwtService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private AuditService auditService;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> loginRequest) {
        String username = loginRequest.get("username");
        String password = loginRequest.get("password");

        if (username == null || password == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Username and password are required"));
        }

        User user = userRepository.findByUsername(username).orElse(null);
        if (user == null || !passwordEncoder.matches(password, user.getPassword())) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
        }

        if (!user.getActive()) {
            return ResponseEntity.status(403).body(Map.of("error", "Account is deactivated"));
        }

        Long carrierId = user.getCarrier() != null ? user.getCarrier().getId() : null;
        String token = jwtService.generateToken(user.getUsername(), user.getRole().name(), carrierId);

        // Update last login
        user.setLastLogin(LocalDateTime.now());
        userRepository.save(user);

        auditService.log("USER_LOGIN", "USER", user.getId(), username, user.getRole().name(), "Login successful");

        return ResponseEntity.ok(Map.of(
                "token", token,
                "username", user.getUsername(),
                "fullName", user.getFullName(),
                "role", user.getRole().name(),
                "carrierId", carrierId != null ? carrierId : "",
                "carrierName", user.getCarrier() != null ? user.getCarrier().getName() : ""));
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(401).body(Map.of("error", "Not authenticated"));
        }

        String token = authHeader.substring(7);
        if (!jwtService.isTokenValid(token)) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid token"));
        }

        String username = jwtService.extractUsername(token);
        User user = userRepository.findByUsername(username).orElse(null);
        if (user == null) {
            return ResponseEntity.status(404).body(Map.of("error", "User not found"));
        }

        return ResponseEntity.ok(Map.of(
                "username", user.getUsername(),
                "fullName", user.getFullName(),
                "role", user.getRole().name(),
                "email", user.getEmail() != null ? user.getEmail() : "",
                "carrierId", user.getCarrier() != null ? user.getCarrier().getId() : "",
                "carrierName", user.getCarrier() != null ? user.getCarrier().getName() : ""));
    }
}
