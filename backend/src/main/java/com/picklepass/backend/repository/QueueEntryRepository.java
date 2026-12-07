package com.picklepass.backend.repository;

import com.picklepass.backend.model.QueueEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface QueueEntryRepository extends JpaRepository<QueueEntry, Long> {
    List<QueueEntry> findByCourtIdAndStatusInOrderByJoinedAtAsc(Long courtId, List<String> statuses);
    Optional<QueueEntry> findByCourtIdAndPlayerIdAndStatusIn(Long courtId, Long playerId, List<String> statuses);
    List<QueueEntry> findByPlayerIdAndStatusInOrderByJoinedAtDesc(Long playerId, List<String> statuses);
}
