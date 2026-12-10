package com.connectly.service.impl;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.connectly.dto.response.ConversationResponse;
import com.connectly.dto.response.MessageResponse;
import com.connectly.entity.Conversation;
import com.connectly.entity.Message;
import com.connectly.entity.User;
import com.connectly.exception.ConversationNotFoundException;
import com.connectly.exception.MessageNotFoundException;
import com.connectly.exception.UserNotFoundException;
import com.connectly.mapper.MessageMapper;
import com.connectly.repository.ConversationRepository;
import com.connectly.repository.MessageRepository;
import com.connectly.repository.UserRepository;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;

@ExtendWith(MockitoExtension.class)
class MessageServiceImplTest {

  @Mock private ConversationRepository conversationRepository;
  @Mock private MessageRepository messageRepository;
  @Mock private UserRepository userRepository;
  @Mock private MessageMapper messageMapper;

  @InjectMocks private MessageServiceImpl messageService;

  private User user;
  private User recipient;
  private Conversation conversation;
  private Message message;

  private static final String USER_EMAIL = "user@example.com";
  private static final Long CONVERSATION_ID = 1L;

  @BeforeEach
  void setUp() {

    user = createUser(1L, USER_EMAIL);
    recipient = createUser(2L, "recipient@example.com");

    conversation = new Conversation();
    conversation.setId(CONVERSATION_ID);
    conversation.setParticipantOne(user);
    conversation.setParticipantTwo(recipient);

    message = new Message();
    message.setId(1L);
    message.setConversation(conversation);
    message.setSender(user);
    message.setContent("Hello!");
    message.setRead(false);
  }

  private User createUser(Long id, String email) {
    User user = new User();
    user.setId(id);
    user.setEmail(email);
    user.setUsername("user" + id);
    user.setEnabled(true);
    return user;
  }

  private void mockCurrentUser() {
    when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.of(user));
  }

  // CREATE OR GET CONVERSATION

  @Test
  void createOrGetConversation_shouldReturnExistingConversation() {

    mockCurrentUser();

    when(userRepository.findById(2L)).thenReturn(Optional.of(recipient));

    when(conversationRepository.findByParticipantOne_IdAndParticipantTwo_Id(1L, 2L))
        .thenReturn(Optional.of(conversation));

    ConversationResponse response = messageService.createOrGetConversation(USER_EMAIL, 2L);

    assertNotNull(response);

    verify(conversationRepository, never()).save(any());
  }

  @Test
  void createOrGetConversation_shouldCreateNewConversation() {

    mockCurrentUser();

    when(userRepository.findById(2L)).thenReturn(Optional.of(recipient));

    when(conversationRepository.findByParticipantOne_IdAndParticipantTwo_Id(1L, 2L))
        .thenReturn(Optional.empty());

    when(conversationRepository.save(any(Conversation.class))).thenReturn(conversation);

    ConversationResponse response = messageService.createOrGetConversation(USER_EMAIL, 2L);

    assertNotNull(response);

    verify(conversationRepository).save(any(Conversation.class));
  }

  @Test
  void createOrGetConversation_shouldRejectSelfConversation() {

    mockCurrentUser();

    when(userRepository.findById(1L)).thenReturn(Optional.of(user));

    assertThrows(
        IllegalArgumentException.class,
        () -> messageService.createOrGetConversation(USER_EMAIL, 1L));

    verify(conversationRepository, never()).save(any());
  }

  @Test
  void createOrGetConversation_shouldThrowWhenRecipientDoesNotExist() {

    mockCurrentUser();

    when(userRepository.findById(99L)).thenReturn(Optional.empty());

    assertThrows(
        UserNotFoundException.class, () -> messageService.createOrGetConversation(USER_EMAIL, 99L));
  }

  // GET CONVERSATIONS

  @Test
  void getMyConversations_shouldReturnConversations() {

    mockCurrentUser();

    when(conversationRepository.findByParticipantOne_IdOrParticipantTwo_IdOrderByUpdatedAtDesc(
            1L, 1L))
        .thenReturn(List.of(conversation));

    when(messageRepository.findTopByConversation_IdOrderByCreatedAtDesc(1L))
        .thenReturn(Optional.empty());

    when(messageRepository.countByConversation_IdAndSender_IdNotAndReadFalse(1L, 1L))
        .thenReturn(0L);

    List<ConversationResponse> result = messageService.getMyConversations(USER_EMAIL);

    assertEquals(1, result.size());
  }

  @Test
  void getMyConversations_shouldReturnEmptyList() {

    mockCurrentUser();

    when(conversationRepository.findByParticipantOne_IdOrParticipantTwo_IdOrderByUpdatedAtDesc(
            1L, 1L))
        .thenReturn(List.of());

    assertTrue(messageService.getMyConversations(USER_EMAIL).isEmpty());
  }

  // GET MESSAGES

  @Test
  void getConversationMessages_shouldReturnMessages() {

    mockCurrentUser();

    PageRequest pageable = PageRequest.of(0, 10);

    Page<Message> messagePage = new PageImpl<>(List.of(message));

    when(conversationRepository.findById(1L)).thenReturn(Optional.of(conversation));

    when(messageRepository.findByConversation_IdOrderByCreatedAtDesc(1L, pageable))
        .thenReturn(messagePage);

    MessageResponse response = new MessageResponse();
    when(messageMapper.toMessageResponse(message)).thenReturn(response);

    Page<MessageResponse> result = messageService.getConversationMessages(USER_EMAIL, 1L, pageable);

    assertEquals(1, result.getTotalElements());
    verify(messageMapper).toMessageResponse(message);
  }

  @Test
  void getConversationMessages_shouldRejectNonParticipant() {

    User outsider = createUser(3L, "outsider@example.com");

    when(userRepository.findByEmail("outsider@example.com")).thenReturn(Optional.of(outsider));

    when(conversationRepository.findById(1L)).thenReturn(Optional.of(conversation));

    assertThrows(
        AccessDeniedException.class,
        () ->
            messageService.getConversationMessages(
                "outsider@example.com", 1L, PageRequest.of(0, 10)));
  }

  @Test
  void getConversationMessages_shouldThrowWhenConversationDoesNotExist() {

    mockCurrentUser();

    when(conversationRepository.findById(99L)).thenReturn(Optional.empty());

    assertThrows(
        ConversationNotFoundException.class,
        () -> messageService.getConversationMessages(USER_EMAIL, 99L, PageRequest.of(0, 10)));
  }

  // SEND MESSAGE

  @Test
  void sendMessage_shouldSendSuccessfully() {

    mockCurrentUser();

    when(conversationRepository.findById(1L)).thenReturn(Optional.of(conversation));

    when(messageRepository.save(any(Message.class))).thenReturn(message);

    MessageResponse response = new MessageResponse();

    when(messageMapper.toMessageResponse(message)).thenReturn(response);

    MessageResponse result = messageService.sendMessage(USER_EMAIL, 1L, "  Hello!  ");

    assertNotNull(result);

    verify(messageRepository)
        .save(
            argThat(
                saved ->
                    saved.getContent().equals("Hello!")
                        && saved.getSender().equals(user)
                        && !saved.isRead()));
  }

  @Test
  void sendMessage_shouldRejectBlankContent() {

    mockCurrentUser();

    when(conversationRepository.findById(1L)).thenReturn(Optional.of(conversation));

    assertThrows(
        IllegalArgumentException.class, () -> messageService.sendMessage(USER_EMAIL, 1L, "   "));

    verify(messageRepository, never()).save(any());
  }

  @Test
  void sendMessage_shouldRejectContentExceedingMaximumLength() {

    mockCurrentUser();

    when(conversationRepository.findById(1L)).thenReturn(Optional.of(conversation));

    assertThrows(
        IllegalArgumentException.class,
        () -> messageService.sendMessage(USER_EMAIL, 1L, "a".repeat(2001)));

    verify(messageRepository, never()).save(any());
  }

  // MARK MESSAGE AS READ

  @Test
  void markMessageAsRead_shouldMarkMessageAsRead() {

    mockCurrentUser();

    message.setSender(recipient);

    when(conversationRepository.findById(1L)).thenReturn(Optional.of(conversation));

    when(messageRepository.findById(1L)).thenReturn(Optional.of(message));

    messageService.markMessageAsRead(USER_EMAIL, 1L, 1L);

    assertTrue(message.isRead());
  }

  @Test
  void markMessageAsRead_shouldRejectOwnMessage() {

    mockCurrentUser();

    when(conversationRepository.findById(1L)).thenReturn(Optional.of(conversation));

    when(messageRepository.findById(1L)).thenReturn(Optional.of(message));

    assertThrows(
        AccessDeniedException.class, () -> messageService.markMessageAsRead(USER_EMAIL, 1L, 1L));
  }

  // UNREAD COUNT

  @Test
  void getUnreadMessageCount_shouldReturnTotalUnreadMessages() {

    mockCurrentUser();

    when(conversationRepository.findByParticipantOne_IdOrParticipantTwo_IdOrderByUpdatedAtDesc(
            1L, 1L))
        .thenReturn(List.of(conversation));

    when(messageRepository.countByConversation_IdAndSender_IdNotAndReadFalse(1L, 1L))
        .thenReturn(5L);

    assertEquals(5L, messageService.getUnreadMessageCount(USER_EMAIL));
  }

  @Test
  void getUnreadMessageCount_shouldReturnZeroWhenNoUnreadMessages() {

    mockCurrentUser();

    when(conversationRepository.findByParticipantOne_IdOrParticipantTwo_IdOrderByUpdatedAtDesc(
            1L, 1L))
        .thenReturn(List.of());

    assertEquals(0L, messageService.getUnreadMessageCount(USER_EMAIL));
  }

  // DELETE MESSAGE

  @Test
  void deleteMessage_shouldDeleteOwnMessage() {

    mockCurrentUser();

    when(conversationRepository.findById(1L)).thenReturn(Optional.of(conversation));

    when(messageRepository.findById(1L)).thenReturn(Optional.of(message));

    messageService.deleteMessage(USER_EMAIL, 1L, 1L);

    verify(messageRepository).delete(message);
  }

  @Test
  void deleteMessage_shouldRejectDeletingAnotherUsersMessage() {

    mockCurrentUser();

    message.setSender(recipient);

    when(conversationRepository.findById(1L)).thenReturn(Optional.of(conversation));

    when(messageRepository.findById(1L)).thenReturn(Optional.of(message));

    assertThrows(
        AccessDeniedException.class, () -> messageService.deleteMessage(USER_EMAIL, 1L, 1L));

    verify(messageRepository, never()).delete(any());
  }

  @Test
  void deleteMessage_shouldThrowWhenMessageDoesNotExist() {

    mockCurrentUser();

    when(conversationRepository.findById(1L)).thenReturn(Optional.of(conversation));

    when(messageRepository.findById(99L)).thenReturn(Optional.empty());

    assertThrows(
        MessageNotFoundException.class, () -> messageService.deleteMessage(USER_EMAIL, 1L, 99L));
  }

  @Test
  void createOrGetConversation_shouldThrowWhenCurrentUserDoesNotExist() {

    when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.empty());

    assertThrows(
        UserNotFoundException.class, () -> messageService.createOrGetConversation(USER_EMAIL, 2L));

    verify(conversationRepository, never()).save(any());
  }

  @Test
  void getMyConversations_shouldThrowWhenCurrentUserDoesNotExist() {

    when(userRepository.findByEmail(USER_EMAIL)).thenReturn(Optional.empty());

    assertThrows(UserNotFoundException.class, () -> messageService.getMyConversations(USER_EMAIL));
  }

  @Test
  void sendMessage_shouldRejectNonParticipant() {

    User outsider = createUser(3L, "outsider@example.com");

    when(userRepository.findByEmail("outsider@example.com")).thenReturn(Optional.of(outsider));

    when(conversationRepository.findById(CONVERSATION_ID)).thenReturn(Optional.of(conversation));

    assertThrows(
        AccessDeniedException.class,
        () -> messageService.sendMessage("outsider@example.com", CONVERSATION_ID, "Hello!"));

    verify(messageRepository, never()).save(any());
  }

  @Test
  void markMessageAsRead_shouldThrowWhenMessageDoesNotExist() {

    mockCurrentUser();

    when(conversationRepository.findById(CONVERSATION_ID)).thenReturn(Optional.of(conversation));

    when(messageRepository.findById(99L)).thenReturn(Optional.empty());

    assertThrows(
        MessageNotFoundException.class,
        () -> messageService.markMessageAsRead(USER_EMAIL, CONVERSATION_ID, 99L));
  }

  @Test
  void deleteMessage_shouldThrowWhenConversationDoesNotExist() {

    mockCurrentUser();

    when(conversationRepository.findById(99L)).thenReturn(Optional.empty());

    assertThrows(
        ConversationNotFoundException.class,
        () -> messageService.deleteMessage(USER_EMAIL, 99L, 1L));

    verify(messageRepository, never()).delete(any());
  }

  @Test
  void getUnreadMessageCount_shouldSumUnreadMessagesAcrossConversations() {

    mockCurrentUser();

    Conversation secondConversation = new Conversation();
    secondConversation.setId(2L);
    secondConversation.setParticipantOne(user);
    secondConversation.setParticipantTwo(recipient);

    when(conversationRepository.findByParticipantOne_IdOrParticipantTwo_IdOrderByUpdatedAtDesc(
            1L, 1L))
        .thenReturn(List.of(conversation, secondConversation));

    when(messageRepository.countByConversation_IdAndSender_IdNotAndReadFalse(1L, 1L))
        .thenReturn(3L);

    when(messageRepository.countByConversation_IdAndSender_IdNotAndReadFalse(2L, 1L))
        .thenReturn(4L);

    assertEquals(7L, messageService.getUnreadMessageCount(USER_EMAIL));
  }
}
