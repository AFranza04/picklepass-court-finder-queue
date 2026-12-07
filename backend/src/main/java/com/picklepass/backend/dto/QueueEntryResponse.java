package com.picklepass.backend.dto;

public record QueueEntryResponse(
        Long entryId,
        Long playerId,
        String playerName,
        String phoneNumber,
        String status,
        String joinedAt
) {}