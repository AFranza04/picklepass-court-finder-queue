package com.picklepass.backend.service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class NotificationService {
    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    @Value("${app.sms.semaphore.api-key:}")
    private String semaphoreApiKey;

    @Value("${app.sms.semaphore.sender-name:PicklePass}")
    private String semaphoreSenderName;

    @Value("${app.email.resend.api-key:}")
    private String resendApiKey;

    @Value("${app.email.from:onboarding@resend.dev}")
    private String emailFrom;

    @Value("${app.frontend.url:http://localhost:5173}")
    private String frontendUrl;

    public void sendTurnAlertSms(String phoneNumber, String playerName, String courtName) {
        String message = String.format(
                "PicklePass Alert: Hi %s, you're UP NEXT on %s! Please head to the court now.",
                playerName, courtName
        );

        if (semaphoreApiKey == null || semaphoreApiKey.isBlank()) {
            log.info("[SMS FALLBACK -> {}] {}", phoneNumber, message);
            return;
        }

        try {
            String formBody = "apikey=" + URLEncoder.encode(semaphoreApiKey, StandardCharsets.UTF_8)
                    + "&number=" + URLEncoder.encode(phoneNumber, StandardCharsets.UTF_8)
                    + "&message=" + URLEncoder.encode(message, StandardCharsets.UTF_8)
                    + "&sendername=" + URLEncoder.encode(semaphoreSenderName, StandardCharsets.UTF_8);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.semaphore.co/api/v4/messages"))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(formBody))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            log.info("Semaphore SMS dispatched to {} (status={})", phoneNumber, response.statusCode());
        } catch (Exception e) {
            log.error("Failed to dispatch SMS to {}: {}", phoneNumber, e.getMessage());
        }
    }

    public void sendPasswordResetEmail(String toEmail, String resetToken) {
        String resetLink = frontendUrl + "/reset-password?token=" + resetToken;

        if (resendApiKey == null || resendApiKey.isBlank()) {
            log.info("[EMAIL FALLBACK -> {}] Password Reset Link: {}", toEmail, resetLink);
            return;
        }

        try {
            String json = String.format(
                    "{\"from\":\"%s\",\"to\":[\"%s\"],\"subject\":\"PicklePass Password Reset\",\"html\":\"<p>Click <a href=\\\"%s\\\">here</a> to reset your PicklePass password. This link expires in 15 minutes.</p>\"}",
                    emailFrom, toEmail, resetLink
            );

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.resend.com/emails"))
                    .header("Authorization", "Bearer " + resendApiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            log.info("Resend password reset email dispatched to {} (status={})", toEmail, response.statusCode());
        } catch (Exception e) {
            log.error("Failed to dispatch password reset email to {}: {}", toEmail, e.getMessage());
        }
    }
}