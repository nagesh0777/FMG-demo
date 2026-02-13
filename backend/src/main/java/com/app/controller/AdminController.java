package com.app.controller;

import com.app.entity.*;
import com.app.repository.*;
import com.app.service.AuditService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    @Autowired
    private CarrierRepository carrierRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private FormRepository formRepository;

    @Autowired
    private AuditService auditService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    // ======= CARRIER MANAGEMENT =======

    @GetMapping("/carriers")
    public ResponseEntity<?> listCarriers() {
        List<Carrier> carriers = carrierRepository.findAll();
        List<Map<String, Object>> result = carriers.stream().map(c -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", c.getId());
            m.put("code", c.getCode());
            m.put("name", c.getName());
            m.put("contactEmail", c.getContactEmail());
            m.put("contactPhone", c.getContactPhone());
            m.put("active", c.getActive());
            m.put("createdAt", c.getCreatedAt());
            m.put("totalClaims", formRepository.countByAssignedCarrier(c));
            m.put("userCount", userRepository.findByCarrier(c).size());
            return m;
        }).collect(Collectors.toList());
        return ResponseEntity.ok(result);
    }

    @PostMapping("/carriers")
    public ResponseEntity<?> createCarrier(@RequestBody Map<String, String> body) {
        String code = body.get("code");
        String name = body.get("name");

        if (code == null || name == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Code and name are required"));
        }

        if (carrierRepository.existsByCode(code)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Carrier code already exists"));
        }

        Carrier carrier = Carrier.builder()
                .code(code)
                .name(name)
                .contactEmail(body.get("contactEmail"))
                .contactPhone(body.get("contactPhone"))
                .address(body.get("address"))
                .apiEndpoint(body.get("apiEndpoint"))
                .build();
        carrierRepository.save(carrier);

        auditService.log("CARRIER_CREATED", "CARRIER", carrier.getId(),
                "SYSTEM", "FMG_ADMIN", "Carrier created: " + name);

        return ResponseEntity.ok(carrier);
    }

    @PutMapping("/carriers/{id}")
    public ResponseEntity<?> updateCarrier(@PathVariable Long id, @RequestBody Map<String, String> body) {
        Carrier carrier = carrierRepository.findById(id).orElse(null);
        if (carrier == null)
            return ResponseEntity.notFound().build();

        if (body.containsKey("name"))
            carrier.setName(body.get("name"));
        if (body.containsKey("contactEmail"))
            carrier.setContactEmail(body.get("contactEmail"));
        if (body.containsKey("contactPhone"))
            carrier.setContactPhone(body.get("contactPhone"));
        if (body.containsKey("address"))
            carrier.setAddress(body.get("address"));
        if (body.containsKey("apiEndpoint"))
            carrier.setApiEndpoint(body.get("apiEndpoint"));
        if (body.containsKey("active"))
            carrier.setActive(Boolean.parseBoolean(body.get("active")));

        carrierRepository.save(carrier);
        return ResponseEntity.ok(carrier);
    }

    // ======= USER MANAGEMENT =======

    @GetMapping("/users")
    public ResponseEntity<?> listUsers() {
        List<User> users = userRepository.findAll();
        List<Map<String, Object>> result = users.stream().map(u -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", u.getId());
            m.put("username", u.getUsername());
            m.put("fullName", u.getFullName());
            m.put("email", u.getEmail());
            m.put("role", u.getRole().name());
            m.put("active", u.getActive());
            m.put("carrierName", u.getCarrier() != null ? u.getCarrier().getName() : null);
            m.put("carrierId", u.getCarrier() != null ? u.getCarrier().getId() : null);
            m.put("lastLogin", u.getLastLogin());
            return m;
        }).collect(Collectors.toList());
        return ResponseEntity.ok(result);
    }

    @PostMapping("/users")
    public ResponseEntity<?> createUser(@RequestBody Map<String, String> body) {
        String username = body.get("username");
        if (userRepository.existsByUsername(username)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Username already exists"));
        }

        User.UserBuilder builder = User.builder()
                .username(username)
                .password(passwordEncoder.encode(body.get("password")))
                .fullName(body.get("fullName"))
                .email(body.get("email"))
                .role(User.Role.valueOf(body.get("role")));

        if (body.containsKey("carrierId") && body.get("carrierId") != null && !body.get("carrierId").isEmpty()) {
            Carrier carrier = carrierRepository.findById(Long.parseLong(body.get("carrierId"))).orElse(null);
            builder.carrier(carrier);
        }

        User user = builder.build();
        userRepository.save(user);

        auditService.log("USER_CREATED", "USER", user.getId(),
                "SYSTEM", "FMG_ADMIN", "User created: " + username + " (" + body.get("role") + ")");

        return ResponseEntity.ok(Map.of("id", user.getId(), "username", user.getUsername()));
    }

    // ======= DASHBOARD STATS =======

    @GetMapping("/dashboard/stats")
    public ResponseEntity<?> getDashboardStats() {
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalClaims", formRepository.count());
        stats.put("submitted", formRepository.countByStatus(Form.Status.SUBMITTED_TO_CARRIER));
        stats.put("pendingCarrier", formRepository.countByStatus(Form.Status.PENDING_CARRIER_DECISION));
        stats.put("carrierApproved", formRepository.countByStatus(Form.Status.CARRIER_APPROVED));
        stats.put("carrierRejected", formRepository.countByStatus(Form.Status.CARRIER_REJECTED));
        stats.put("manualReview", formRepository.countByStatus(Form.Status.MANUAL_REVIEW));
        stats.put("approved", formRepository.countByStatus(Form.Status.APPROVED));
        stats.put("rejected", formRepository.countByStatus(Form.Status.REJECTED));
        stats.put("pending", formRepository.countByStatus(Form.Status.PENDING));
        stats.put("processing", formRepository.countByStatus(Form.Status.PROCESSING));
        stats.put("pendingReview", formRepository.countByStatus(Form.Status.PENDING_REVIEW));
        stats.put("totalCarriers", carrierRepository.count());
        stats.put("totalUsers", userRepository.count());
        return ResponseEntity.ok(stats);
    }

    // ======= OVERRIDE DECISION (FMG Admin Only) =======

    @PostMapping("/claims/{id}/override")
    public ResponseEntity<?> overrideDecision(@PathVariable Long id, @RequestBody Map<String, String> body) {
        Form form = formRepository.findById(id).orElse(null);
        if (form == null)
            return ResponseEntity.notFound().build();

        String newStatus = body.get("status");
        String reason = body.get("reason");

        Form.Status oldStatus = form.getStatus();
        form.setStatus(Form.Status.valueOf(newStatus));
        form.setTpaRecommendationReason(reason);
        formRepository.save(form);

        auditService.log("DECISION_OVERRIDE", "CLAIM", id,
                "FMG_ADMIN", "FMG_ADMIN",
                "Status changed from " + oldStatus + " to " + newStatus + ". Reason: " + reason);

        return ResponseEntity.ok(Map.of("status", "overridden", "newStatus", newStatus));
    }

    // ======= AUDIT LOGS =======

    @GetMapping("/audit-logs")
    public ResponseEntity<?> getAuditLogs() {
        return ResponseEntity.ok(auditService.getAllLogs());
    }

    @GetMapping("/audit-logs/claim/{id}")
    public ResponseEntity<?> getClaimAuditLogs(@PathVariable Long id) {
        return ResponseEntity.ok(auditService.getLogsByEntity("CLAIM", id));
    }
}
