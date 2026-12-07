package com.picklepass.backend.dto;

public record CourtResponse(
        Long id,
        String name,
        String location,
        String status,
        Integer playersPerMatch,
        Long organizerId,
        String organizerName,
        long waitingCount,
        long onCourtCount
) {}