package com.picklepass.backend.service;

import com.picklepass.backend.dto.CourtResponse;
import com.picklepass.backend.dto.CreateCourtRequest;
import com.picklepass.backend.dto.MyQueueResponse;
import com.picklepass.backend.dto.QueueEntryResponse;
import com.picklepass.backend.model.Court;
import com.picklepass.backend.model.QueueEntry;
import com.picklepass.backend.model.Role;
import com.picklepass.backend.model.User;
import com.picklepass.backend.repository.CourtRepository;
import com.picklepass.backend.repository.QueueEntryRepository;
import com.picklepass.backend.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
public class CourtQueueService {

    private final CourtRepository courtRepository;
    private final QueueEntryRepository queueEntryRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public CourtQueueService(CourtRepository courtRepository,
                             QueueEntryRepository queueEntryRepository,
                             UserRepository userRepository,
                             NotificationService notificationService) {
        this.courtRepository = courtRepository;
        this.queueEntryRepository = queueEntryRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public Page<CourtResponse> getAllCourts(String query, String status, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 50);

        return courtRepository.searchCourts(query, status, PageRequest.of(safePage, safeSize))
                .map(c -> {
                    var activeQueue = queueEntryRepository
                            .findByCourtIdAndStatusInOrderByJoinedAtAsc(c.getId(), List.of("WAITING", "ON_COURT"));
                    long waitingCount = activeQueue.stream().filter(q -> "WAITING".equals(q.getStatus())).count();
                    long onCourtCount = activeQueue.stream().filter(q -> "ON_COURT".equals(q.getStatus())).count();

                    return new CourtResponse(
                            c.getId(),
                            c.getName(),
                            c.getLocation(),
                            c.getStatus(),
                            c.getPlayersPerMatch(),
                            c.getOrganizer().getId(),
                            c.getOrganizer().getFullName(),
                            waitingCount,
                            onCourtCount
                    );
                });
    }

    @Transactional
    public Map<String, Object> createCourt(String email, CreateCourtRequest request) {
        User organizer = getUserByEmail(email);
        if (organizer.getRole() != Role.ORGANIZER) {
            throw new AccessDeniedException("Only organizers can create courts.");
        }

        Court court = new Court();
        court.setName(request.getName().trim());
        court.setLocation(request.getLocation().trim());
        court.setPlayersPerMatch(request.getPlayersPerMatch() != null ? request.getPlayersPerMatch() : 4);
        court.setStatus("OPEN");
        court.setOrganizer(organizer);
        courtRepository.save(court);

        return Map.of("message", "Court created successfully.", "id", court.getId());
    }

    @Transactional
    public Map<String, Object> toggleCourtStatus(String email, Long courtId) {
        User organizer = getUserByEmail(email);
        Court court = getCourtOrThrow(courtId);

        if (!court.getOrganizer().getId().equals(organizer.getId())) {
            throw new AccessDeniedException("You can only manage your own courts.");
        }

        court.setStatus("OPEN".equals(court.getStatus()) ? "CLOSED" : "OPEN");
        courtRepository.save(court);
        return Map.of("message", "Court status updated to " + court.getStatus(), "status", court.getStatus());
    }

    @Transactional(readOnly = true)
    public List<QueueEntryResponse> getCourtQueue(Long courtId) {
        getCourtOrThrow(courtId);
        return queueEntryRepository
                .findByCourtIdAndStatusInOrderByJoinedAtAsc(courtId, List.of("ON_COURT", "WAITING"))
                .stream()
                .map(e -> new QueueEntryResponse(
                        e.getId(),
                        e.getPlayer().getId(),
                        e.getPlayer().getFullName(),
                        e.getPlayer().getPhoneNumber(),
                        e.getStatus(),
                        e.getJoinedAt().toString()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MyQueueResponse> getMyActiveQueues(String email) {
        User player = getUserByEmail(email);
        var myEntries = queueEntryRepository
                .findByPlayerIdAndStatusInOrderByJoinedAtDesc(player.getId(), List.of("ON_COURT", "WAITING"));

        return myEntries.stream().map(e -> {
            var courtQueue = queueEntryRepository
                    .findByCourtIdAndStatusInOrderByJoinedAtAsc(e.getCourt().getId(), List.of("ON_COURT", "WAITING"));
            int position = 1;
            for (int i = 0; i < courtQueue.size(); i++) {
                if (courtQueue.get(i).getId().equals(e.getId())) {
                    position = i + 1;
                    break;
                }
            }
            return new MyQueueResponse(
                    e.getId(),
                    e.getCourt().getId(),
                    e.getCourt().getName(),
                    e.getCourt().getLocation(),
                    e.getStatus(),
                    position
            );
        }).toList();
    }

    @Transactional
    public Map<String, Object> joinQueue(String email, Long courtId) {
        User player = getUserByEmail(email);
        if (player.getRole() != Role.PLAYER) {
            throw new AccessDeniedException("Only players can join court queues.");
        }

        Court court = getCourtOrThrow(courtId);
        if (!"OPEN".equals(court.getStatus())) {
            throw new IllegalArgumentException("This court is currently closed.");
        }

        boolean alreadyQueued = queueEntryRepository
                .findByCourtIdAndPlayerIdAndStatusIn(courtId, player.getId(), List.of("WAITING", "ON_COURT"))
                .isPresent();
        if (alreadyQueued) {
            throw new IllegalStateException("You are already in the active queue for this court.");
        }

        QueueEntry entry = new QueueEntry();
        entry.setCourt(court);
        entry.setPlayer(player);
        entry.setStatus("WAITING");
        queueEntryRepository.save(entry);

        return Map.of("message", "Joined queue for " + court.getName() + "!");
    }

    @Transactional
    public Map<String, Object> leaveQueue(String email, Long courtId) {
        User player = getUserByEmail(email);
        getCourtOrThrow(courtId);

        QueueEntry entry = queueEntryRepository
                .findByCourtIdAndPlayerIdAndStatusIn(courtId, player.getId(), List.of("WAITING"))
                .orElseThrow(() -> new IllegalArgumentException("You do not have a waiting queue entry for this court."));

        entry.setStatus("CANCELLED");
        queueEntryRepository.save(entry);
        return Map.of("message", "Left the court queue.");
    }

    @Transactional
    public Map<String, Object> callNextMatch(String email, Long courtId) {
        User organizer = getUserByEmail(email);
        Court court = getCourtOrThrow(courtId);

        if (!court.getOrganizer().getId().equals(organizer.getId())) {
            throw new AccessDeniedException("Unauthorized to manage this court's queue.");
        }

        if (!"OPEN".equals(court.getStatus())) {
            throw new IllegalStateException("Cannot call a match while the court is CLOSED.");
        }

        var onCourt = queueEntryRepository
                .findByCourtIdAndStatusInOrderByJoinedAtAsc(courtId, List.of("ON_COURT"));
        if (!onCourt.isEmpty()) {
            throw new IllegalStateException("Finish the current on-court match before calling the next group.");
        }

        var waiting = queueEntryRepository
                .findByCourtIdAndStatusInOrderByJoinedAtAsc(courtId, List.of("WAITING"));
        if (waiting.isEmpty()) {
            throw new IllegalArgumentException("No players currently waiting in the queue.");
        }

        int batchSize = Math.min(court.getPlayersPerMatch(), waiting.size());
        for (int i = 0; i < batchSize; i++) {
            QueueEntry nextPlayer = waiting.get(i);
            nextPlayer.setStatus("ON_COURT");
            queueEntryRepository.save(nextPlayer);

            User player = nextPlayer.getPlayer();
            notificationService.sendTurnAlertSms(
                    player.getPhoneNumber(),
                    player.getFullName(),
                    court.getName()
            );
        }

        return Map.of("message", "Called " + batchSize + " player(s) onto the court and sent turn alerts!");
    }

    @Transactional
    public Map<String, Object> completeCurrentMatch(String email, Long courtId) {
        User organizer = getUserByEmail(email);
        Court court = getCourtOrThrow(courtId);

        if (!court.getOrganizer().getId().equals(organizer.getId())) {
            throw new AccessDeniedException("Unauthorized to manage this court's queue.");
        }

        var onCourt = queueEntryRepository
                .findByCourtIdAndStatusInOrderByJoinedAtAsc(courtId, List.of("ON_COURT"));
        if (onCourt.isEmpty()) {
            throw new IllegalArgumentException("No active match is currently on court.");
        }

        for (QueueEntry entry : onCourt) {
            entry.setStatus("COMPLETED");
            queueEntryRepository.save(entry);
        }

        return Map.of("message", "Match completed! Court is ready for the next rotation.");
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("User account not found."));
    }

    private Court getCourtOrThrow(Long courtId) {
        return courtRepository.findById(courtId)
                .orElseThrow(() -> new EntityNotFoundException("Court not found."));
    }
}