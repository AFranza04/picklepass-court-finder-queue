package com.picklepass.backend.service;
import com.picklepass.backend.dto.CreateCourtRequest;
import com.picklepass.backend.model.Court;
import com.picklepass.backend.model.QueueEntry;
import com.picklepass.backend.model.Role;
import com.picklepass.backend.model.User;
import com.picklepass.backend.repository.CourtRepository;
import com.picklepass.backend.repository.QueueEntryRepository;
import com.picklepass.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
@ExtendWith(MockitoExtension.class) class CourtQueueServiceTest {
@Mock private CourtRepository courtRepository;
@Mock private QueueEntryRepository queueEntryRepository;
@Mock private UserRepository userRepository;
@Mock private NotificationService notificationService;
@InjectMocks private CourtQueueService courtQueueService;
private User organizer;
private User player1;
private User player2;
private Court openCourt;
@BeforeEach void setUp() {
organizer = new User();
organizer.setId(1L);
organizer.setFullName("Coach Andrie");
organizer.setEmail("organizer@picklepass.com");
organizer.setPhoneNumber("09171112222");
organizer.setRole(Role.ORGANIZER);
player1 = new User();
player1.setId(2L);
player1.setFullName("Player One");
player1.setEmail("p1@picklepass.com");
player1.setPhoneNumber("09173334444");
player1.setRole(Role.PLAYER);
player2 = new User();
player2.setId(3L);
player2.setFullName("Player Two");
player2.setEmail("p2@picklepass.com");
player2.setPhoneNumber("09175556666");
player2.setRole(Role.PLAYER);
openCourt = new Court();
openCourt.setId(10L);
openCourt.setName("Tigs Rally Zone Court 1");
openCourt.setLocation("Minglanilla, Cebu");
openCourt.setStatus("OPEN");
openCourt.setPlayersPerMatch(2);
openCourt.setOrganizer(organizer);
}
@Test void createCourt_succeedsForOrganizer() {
CreateCourtRequest req = new CreateCourtRequest();
req.setName("Paddle Smashers Court A");
req.setLocation("Tungkil, Minglanilla");
req.setPlayersPerMatch(4);
when(userRepository.findByEmail("organizer@picklepass.com")).thenReturn(Optional.of(organizer));
when(courtRepository.save(any(Court.class))).thenAnswer(inv -> {
Court saved = inv.getArgument(0);
saved.setId(99L);
return saved;
});
Map<String, Object> result = courtQueueService.createCourt("organizer@picklepass.com", req);
assertEquals("Court created successfully.", result.get("message"));
assertEquals(99L, result.get("id"));
verify(courtRepository).save(any(Court.class));
}
@Test void joinQueue_succeedsForPlayerOnOpenCourt() {
when(userRepository.findByEmail("p1@picklepass.com")).thenReturn(Optional.of(player1));
when(courtRepository.findById(10L)).thenReturn(Optional.of(openCourt));
when(queueEntryRepository.findByCourtIdAndPlayerIdAndStatusIn(eq(10L), eq(2L), anyList())).thenReturn(Optional.empty());
Map<String, Object> result = courtQueueService.joinQueue("p1@picklepass.com", 10L);
assertTrue(result.get("message").toString().contains("Joined queue"));
verify(queueEntryRepository).save(any(QueueEntry.class));
}
@Test void joinQueue_rejectsOrganizerAccount() {
when(userRepository.findByEmail("organizer@picklepass.com")).thenReturn(Optional.of(organizer));
assertThrows(AccessDeniedException.class, () -> courtQueueService.joinQueue("organizer@picklepass.com", 10L));
verify(queueEntryRepository, never()).save(any());
}
@Test void joinQueue_rejectsClosedCourt() {
openCourt.setStatus("CLOSED");
when(userRepository.findByEmail("p1@picklepass.com")).thenReturn(Optional.of(player1));
when(courtRepository.findById(10L)).thenReturn(Optional.of(openCourt));
IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> courtQueueService.joinQueue("p1@picklepass.com", 10L));
assertEquals("This court is currently closed.", ex.getMessage());
}
@Test void joinQueue_rejectsDuplicateActiveEntry() {
when(userRepository.findByEmail("p1@picklepass.com")).thenReturn(Optional.of(player1));
when(courtRepository.findById(10L)).thenReturn(Optional.of(openCourt));
when(queueEntryRepository.findByCourtIdAndPlayerIdAndStatusIn(eq(10L), eq(2L), anyList())).thenReturn(Optional.of(new QueueEntry()));
IllegalStateException ex = assertThrows(IllegalStateException.class, () -> courtQueueService.joinQueue("p1@picklepass.com", 10L));
assertEquals("You are already in the active queue for this court.", ex.getMessage());
}
@Test void callNextMatch_promotesBatchAndDispatchesSmsAlerts() {
QueueEntry e1 = new QueueEntry();
e1.setId(101L);
e1.setCourt(openCourt);
e1.setPlayer(player1);
e1.setStatus("WAITING");
e1.setJoinedAt(LocalDateTime.now().minusMinutes(5));
QueueEntry e2 = new QueueEntry();
e2.setId(102L);
e2.setCourt(openCourt);
e2.setPlayer(player2);
e2.setStatus("WAITING");
e2.setJoinedAt(LocalDateTime.now().minusMinutes(2));
when(userRepository.findByEmail("organizer@picklepass.com")).thenReturn(Optional.of(organizer));
when(courtRepository.findById(10L)).thenReturn(Optional.of(openCourt));
when(queueEntryRepository.findByCourtIdAndStatusInOrderByJoinedAtAsc(10L, List.of("ON_COURT"))).thenReturn(List.of());
when(queueEntryRepository.findByCourtIdAndStatusInOrderByJoinedAtAsc(10L, List.of("WAITING"))).thenReturn(List.of(e1, e2));
Map<String, Object> result = courtQueueService.callNextMatch("organizer@picklepass.com", 10L);
assertEquals("ON_COURT", e1.getStatus());
assertEquals("ON_COURT", e2.getStatus());
assertTrue(result.get("message").toString().contains("Called 2 player(s)"));
verify(notificationService).sendTurnAlertSms("09173334444", "Player One", "Tigs Rally Zone Court 1");
verify(notificationService).sendTurnAlertSms("09175556666", "Player Two", "Tigs Rally Zone Court 1");
}
@Test void callNextMatch_rejectsUnauthorizedOrganizer() {
User otherOrganizer = new User();
otherOrganizer.setId(77L);
otherOrganizer.setEmail("other@picklepass.com");
otherOrganizer.setRole(Role.ORGANIZER);
when(userRepository.findByEmail("other@picklepass.com")).thenReturn(Optional.of(otherOrganizer));
when(courtRepository.findById(10L)).thenReturn(Optional.of(openCourt));
assertThrows(AccessDeniedException.class, () -> courtQueueService.callNextMatch("other@picklepass.com", 10L));
verify(notificationService, never()).sendTurnAlertSms(any(), any(), any());
}
@Test void completeCurrentMatch_marksOnCourtPlayersCompleted() {
QueueEntry active = new QueueEntry();
active.setId(101L);
active.setCourt(openCourt);
active.setPlayer(player1);
active.setStatus("ON_COURT");
when(userRepository.findByEmail("organizer@picklepass.com")).thenReturn(Optional.of(organizer));
when(courtRepository.findById(10L)).thenReturn(Optional.of(openCourt));
when(queueEntryRepository.findByCourtIdAndStatusInOrderByJoinedAtAsc(10L, List.of("ON_COURT"))).thenReturn(List.of(active));
Map<String, Object> result = courtQueueService.completeCurrentMatch("organizer@picklepass.com", 10L);
assertEquals("COMPLETED", active.getStatus());
assertTrue(result.get("message").toString().contains("Match completed"));
verify(queueEntryRepository).save(active);
}
}