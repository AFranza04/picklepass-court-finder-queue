package com.picklepass.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.picklepass.backend.model.Court;

public interface CourtRepository extends JpaRepository<Court, Long> {

    @Query("""
        SELECT c FROM Court c
        WHERE (:query IS NULL OR :query = ''
               OR LOWER(c.name) LIKE LOWER(CONCAT('%', :query, '%'))
               OR LOWER(c.location) LIKE LOWER(CONCAT('%', :query, '%')))
          AND (:status IS NULL OR :status = '' OR UPPER(:status) = 'ALL'
               OR UPPER(c.status) = UPPER(:status))
        ORDER BY c.createdAt DESC
    """)
    Page<Court> searchCourts(@Param("query") String query,
                             @Param("status") String status,
                             Pageable pageable);
}