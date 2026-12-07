package com.picklepass.backend.controller;

import com.picklepass.backend.dto.CourtResponse;
import com.picklepass.backend.dto.CreateCourtRequest;
import com.picklepass.backend.dto.MyQueueResponse;
import com.picklepass.backend.dto.QueueEntryResponse;
import com.picklepass.backend.service.CourtQueueService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/courts")
public class CourtQueueController {

    private final CourtQueueService courtQueueService;

    public CourtQueueController(CourtQueueService courtQueueService) {
        this.courtQueueService = courtQueueService;
    }

    @GetMapping
    public ResponseEntity<Page<CourtResponse>> getAllCourts(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(courtQueueService.getAllCourts(query, status, page, size));
    }

    @PostMapping
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<Map<String, Object>> createCourt(Authentication auth,
                                                           @Valid @RequestBody CreateCourtRequest request) {
        return ResponseEntity.ok(courtQueueService.createCourt(auth.getName(), request));
    }

    @PutMapping("/{courtId}/toggle-status")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<Map<String, Object>> toggleCourtStatus(Authentication auth,
                                                                 @PathVariable Long courtId) {
        return ResponseEntity.ok(courtQueueService.toggleCourtStatus(auth.getName(), courtId));
    }

    @GetMapping("/{courtId}/queue")
    public ResponseEntity<List<QueueEntryResponse>> getCourtQueue(@PathVariable Long courtId) {
        return ResponseEntity.ok(courtQueueService.getCourtQueue(courtId));
    }

    @GetMapping("/my-queues")
    @PreAuthorize("hasRole('PLAYER')")
    public ResponseEntity<List<MyQueueResponse>> getMyActiveQueues(Authentication auth) {
        return ResponseEntity.ok(courtQueueService.getMyActiveQueues(auth.getName()));
    }

    @PostMapping("/{courtId}/join")
    @PreAuthorize("hasRole('PLAYER')")
    public ResponseEntity<Map<String, Object>> joinQueue(Authentication auth,
                                                         @PathVariable Long courtId) {
        return ResponseEntity.ok(courtQueueService.joinQueue(auth.getName(), courtId));
    }

    @DeleteMapping("/{courtId}/leave")
    @PreAuthorize("hasRole('PLAYER')")
    public ResponseEntity<Map<String, Object>> leaveQueue(Authentication auth,
                                                          @PathVariable Long courtId) {
        return ResponseEntity.ok(courtQueueService.leaveQueue(auth.getName(), courtId));
    }

    @PostMapping("/{courtId}/call-next")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<Map<String, Object>> callNextMatch(Authentication auth,
                                                             @PathVariable Long courtId) {
        return ResponseEntity.ok(courtQueueService.callNextMatch(auth.getName(), courtId));
    }

    @PostMapping("/{courtId}/complete-match")
    @PreAuthorize("hasRole('ORGANIZER')")
    public ResponseEntity<Map<String, Object>> completeCurrentMatch(Authentication auth,
                                                                    @PathVariable Long courtId) {
        return ResponseEntity.ok(courtQueueService.completeCurrentMatch(auth.getName(), courtId));
    }
}