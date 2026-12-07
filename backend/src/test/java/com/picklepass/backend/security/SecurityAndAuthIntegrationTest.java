package com.picklepass.backend.security;
import com.picklepass.backend.controller.AuthController;
import com.picklepass.backend.controller.CourtQueueController;
import com.picklepass.backend.repository.UserRepository;
import com.picklepass.backend.service.CourtQueueService;
import com.picklepass.backend.service.NotificationService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import java.util.Map;
import java.util.Optional;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
@WebMvcTest(controllers = {AuthController.class, CourtQueueController.class}) @Import({SecurityConfig.class, JwtFilter.class, JwtUtil.class}) class SecurityAndAuthIntegrationTest {
@Autowired private MockMvc mockMvc;
@Autowired private JwtUtil jwtUtil;
@MockitoBean private UserRepository userRepository;
@MockitoBean private PasswordEncoder passwordEncoder;
@MockitoBean private NotificationService notificationService;
@MockitoBean private CourtQueueService courtQueueService;
@Test void protectedEndpoint_rejectsUnauthenticatedRequests() throws Exception {
mockMvc.perform(get("/api/courts")).andExpect(status().isForbidden());
}
@Test void organizerEndpoint_forbidsPlayerJwt() throws Exception {
String playerToken = jwtUtil.generateToken("player@picklepass.com", "PLAYER");
mockMvc.perform(post("/api/courts/1/call-next").header("Authorization", "Bearer " + playerToken)).andExpect(status().isForbidden());
}
@Test void organizerEndpoint_allowsOrganizerJwt() throws Exception {
String organizerToken = jwtUtil.generateToken("org@picklepass.com", "ORGANIZER");
when(courtQueueService.callNextMatch("org@picklepass.com", 1L)).thenReturn(Map.of("message", "Called 4 player(s) onto the court and sent turn alerts!"));
mockMvc.perform(post("/api/courts/1/call-next").header("Authorization", "Bearer " + organizerToken)).andExpect(status().isOk()).andExpect(jsonPath("$.message").value("Called 4 player(s) onto the court and sent turn alerts!"));
}
@Test void forgotPassword_doesNotLeakTokenOrUserExistence() throws Exception {
when(userRepository.findByEmail("unknown@picklepass.com")).thenReturn(Optional.empty());
mockMvc.perform(post("/api/auth/forgot-password").contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"unknown@picklepass.com\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.resetToken").doesNotExist()).andExpect(jsonPath("$.message").exists());
}
@Test void login_enforcesRateLimitAfterTenRequestsPerMinute() throws Exception {
when(userRepository.findByEmail(any())).thenReturn(Optional.empty());
String payload = "{\"email\":\"brute@picklepass.com\",\"password\":\"wrongpass\"}";
for (int i = 0;
i < 10;
i++) {
mockMvc.perform(post("/api/auth/login").with(req -> {
req.setRemoteAddr("10.0.0.55");
return req;
}).contentType(MediaType.APPLICATION_JSON).content(payload)).andExpect(status().isUnauthorized());
}
mockMvc.perform(post("/api/auth/login").with(req -> {
req.setRemoteAddr("10.0.0.55");
return req;
}).contentType(MediaType.APPLICATION_JSON).content(payload)).andExpect(status().isTooManyRequests());
}
}