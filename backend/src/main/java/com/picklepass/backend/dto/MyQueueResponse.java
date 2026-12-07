package com.picklepass.backend.dto;

public record MyQueueResponse(
        Long entryId,
        Long courtId,
        String courtName,
        String location,
        String status,
        int position
) {}