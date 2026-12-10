package com.connectly.controller;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.connectly.entity.Conversation;
import com.connectly.entity.Message;
import com.connectly.entity.User;
import com.connectly.enums.Role;
import com.connectly.repository.ConversationRepository;
import com.connectly.repository.MessageRepository;
import com.connectly.repository.UserRepository;
import com.connectly.service.MessageService;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@ActiveProfiles("test")
class MessageControllerTest {

  @Autowired private MockMvc mockMvc;

  @Autowired private UserRepository userRepository;

  @Autowired private ConversationRepository conversationRepository;

  @Autowired private MessageRepository messageRepository;

  @Autowired private MessageService messageService;

  private User firstUser;
  private User secondUser;
  private User outsider;

  private Conversation conversation;

  @BeforeEach
  void setUp() {

    firstUser = createUser("firstuser", "first@example.com");
    secondUser = createUser("seconduser", "second@example.com");
    outsider = createUser("outsider", "outsider@example.com");

    conversation = createConversation(firstUser, secondUser);
  }

  private User createUser(String username, String email) {

    String uniqueId = UUID.randomUUID().toString().substring(0, 8);

    User user = new User();

    user.setUsername(username + uniqueId);
    user.setEmail(uniqueId + email);
    user.setPassword("encodedPassword");
    user.setRole(Role.OPERATOR);
    user.setEnabled(true);

    return userRepository.save(user);
  }

  private Conversation createConversation(User first, User second) {

    Conversation conversation = new Conversation();

    if (first.getId() < second.getId()) {
      conversation.setParticipantOne(first);
      conversation.setParticipantTwo(second);
    } else {
      conversation.setParticipantOne(second);
      conversation.setParticipantTwo(first);
    }

    return conversationRepository.save(conversation);
  }

  private Message createMessage(Conversation conversation, User sender, String content) {

    Message message = new Message();

    message.setConversation(conversation);
    message.setSender(sender);
    message.setContent(content);
    message.setRead(false);

    return messageRepository.save(message);
  }

  private RequestPostProcessor authenticatedAs(String email) {

    return jwt()
        .jwt(jwt -> jwt.subject(email))
        .authorities(new SimpleGrantedAuthority("ROLE_OPERATOR"));
  }

  private RequestPostProcessor authenticatedAs(String email, Role role) {

    return jwt()
        .jwt(jwt -> jwt.subject(email))
        .authorities(new SimpleGrantedAuthority("ROLE_" + role.name()));
  }

  private String messageRequest(String content) throws Exception {

    return new ObjectMapper().writeValueAsString(Map.of("content", content));
  }

  // CREATE OR GET CONVERSATION

  @Test
  void createOrGetConversation_shouldReturnExistingConversation() throws Exception {

    mockMvc
        .perform(
            post("/api/conversations")
                .with(authenticatedAs(firstUser.getEmail()))
                .param("recipientUserId", secondUser.getId().toString()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(conversation.getId()))
        .andExpect(jsonPath("$.otherParticipantId").value(secondUser.getId()))
        .andExpect(jsonPath("$.otherParticipantUsername").value(secondUser.getUsername()));
  }

  @Test
  void createOrGetConversation_shouldCreateNewConversation() throws Exception {

    conversationRepository.deleteById(conversation.getId());
    conversationRepository.flush();

    mockMvc
        .perform(
            post("/api/conversations")
                .with(authenticatedAs(firstUser.getEmail()))
                .param("recipientUserId", secondUser.getId().toString()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").exists())
        .andExpect(jsonPath("$.otherParticipantId").value(secondUser.getId()));
  }

  @Test
  void createOrGetConversation_shouldRejectSelfConversation() throws Exception {

    mockMvc
        .perform(
            post("/api/conversations")
                .with(authenticatedAs(firstUser.getEmail()))
                .param("recipientUserId", firstUser.getId().toString()))
        .andExpect(status().isBadRequest());
  }

  @Test
  void createOrGetConversation_shouldReturnNotFoundForUnknownRecipient() throws Exception {

    mockMvc
        .perform(
            post("/api/conversations")
                .with(authenticatedAs(firstUser.getEmail()))
                .param("recipientUserId", "999999"))
        .andExpect(status().isNotFound());
  }

  @Test
  void createOrGetConversation_shouldRejectUnauthenticatedRequest() throws Exception {

    mockMvc
        .perform(post("/api/conversations").param("recipientUserId", secondUser.getId().toString()))
        .andExpect(status().isUnauthorized());
  }

  // GET MY CONVERSATIONS

  @Test
  void getMyConversations_shouldReturnConversations() throws Exception {

    mockMvc
        .perform(get("/api/conversations").with(authenticatedAs(firstUser.getEmail())))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.length()").value(1))
        .andExpect(jsonPath("$[0].otherParticipantId").value(secondUser.getId()));
  }

  @Test
  void getMyConversations_shouldReturnEmptyListForUserWithoutConversations() throws Exception {

    mockMvc
        .perform(get("/api/conversations").with(authenticatedAs(outsider.getEmail())))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.length()").value(0));
  }

  // GET CONVERSATION MESSAGES

  @Test
  void getConversationMessages_shouldReturnMessages() throws Exception {

    createMessage(conversation, secondUser, "Hello!");
    createMessage(conversation, firstUser, "Hi!");

    mockMvc
        .perform(
            get("/api/conversations/{conversationId}/messages", conversation.getId())
                .with(authenticatedAs(firstUser.getEmail())))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.content.length()").value(2));
  }

  @Test
  void getConversationMessages_shouldRejectNonParticipant() throws Exception {

    mockMvc
        .perform(
            get("/api/conversations/{conversationId}/messages", conversation.getId())
                .with(authenticatedAs(outsider.getEmail())))
        .andExpect(status().isForbidden());
  }

  @Test
  void getConversationMessages_shouldReturnNotFoundForUnknownConversation() throws Exception {

    mockMvc
        .perform(
            get("/api/conversations/{conversationId}/messages", 999999L)
                .with(authenticatedAs(firstUser.getEmail())))
        .andExpect(status().isNotFound());
  }

  // SEND MESSAGE

  @Test
  void sendMessage_shouldReturnCreated() throws Exception {

    mockMvc
        .perform(
            post("/api/conversations/{conversationId}/messages", conversation.getId())
                .with(authenticatedAs(firstUser.getEmail()))
                .contentType(MediaType.APPLICATION_JSON)
                .content(messageRequest("Hello there!")))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.content").value("Hello there!"))
        .andExpect(jsonPath("$.senderId").value(firstUser.getId()));
  }

  @Test
  void sendMessage_shouldTrimContent() throws Exception {

    mockMvc
        .perform(
            post("/api/conversations/{conversationId}/messages", conversation.getId())
                .with(authenticatedAs(firstUser.getEmail()))
                .contentType(MediaType.APPLICATION_JSON)
                .content(messageRequest("  Hello!  ")))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.content").value("Hello!"));
  }

  @Test
  void sendMessage_shouldRejectBlankContent() throws Exception {

    mockMvc
        .perform(
            post("/api/conversations/{conversationId}/messages", conversation.getId())
                .with(authenticatedAs(firstUser.getEmail()))
                .contentType(MediaType.APPLICATION_JSON)
                .content(messageRequest("   ")))
        .andExpect(status().isBadRequest());
  }

  @Test
  void sendMessage_shouldRejectContentExceedingMaximumLength() throws Exception {

    mockMvc
        .perform(
            post("/api/conversations/{conversationId}/messages", conversation.getId())
                .with(authenticatedAs(firstUser.getEmail()))
                .contentType(MediaType.APPLICATION_JSON)
                .content(messageRequest("a".repeat(2001))))
        .andExpect(status().isBadRequest());
  }

  @Test
  void sendMessage_shouldRejectNonParticipant() throws Exception {

    mockMvc
        .perform(
            post("/api/conversations/{conversationId}/messages", conversation.getId())
                .with(authenticatedAs(outsider.getEmail()))
                .contentType(MediaType.APPLICATION_JSON)
                .content(messageRequest("Unauthorized message")))
        .andExpect(status().isForbidden());
  }

  // MARK MESSAGE AS READ

  @Test
  void markMessageAsRead_shouldReturnNoContent() throws Exception {

    Message message = createMessage(conversation, secondUser, "Unread message");

    mockMvc
        .perform(
            put(
                    "/api/conversations/{conversationId}/messages/{messageId}/read",
                    conversation.getId(),
                    message.getId())
                .with(authenticatedAs(firstUser.getEmail())))
        .andExpect(status().isNoContent());

    assertTrue(messageRepository.findById(message.getId()).orElseThrow().isRead());
  }

  @Test
  void markMessageAsRead_shouldRejectOwnMessage() throws Exception {

    Message message = createMessage(conversation, firstUser, "My message");

    mockMvc
        .perform(
            put(
                    "/api/conversations/{conversationId}/messages/{messageId}/read",
                    conversation.getId(),
                    message.getId())
                .with(authenticatedAs(firstUser.getEmail())))
        .andExpect(status().isForbidden());
  }

  // UNREAD COUNT

  @Test
  void getUnreadMessageCount_shouldReturnUnreadCount() throws Exception {

    createMessage(conversation, secondUser, "First unread");
    createMessage(conversation, secondUser, "Second unread");
    createMessage(conversation, firstUser, "My message");

    mockMvc
        .perform(get("/api/messages/unread/count").with(authenticatedAs(firstUser.getEmail())))
        .andExpect(status().isOk())
        .andExpect(content().string("2"));
  }

  // DELETE MESSAGE

  @Test
  void deleteMessage_shouldReturnNoContent() throws Exception {

    Message message = createMessage(conversation, firstUser, "Message to delete");

    mockMvc
        .perform(
            delete(
                    "/api/conversations/{conversationId}/messages/{messageId}",
                    conversation.getId(),
                    message.getId())
                .with(authenticatedAs(firstUser.getEmail())))
        .andExpect(status().isNoContent());

    assertFalse(messageRepository.existsById(message.getId()));
  }

  @Test
  void deleteMessage_shouldRejectDeletingAnotherUsersMessage() throws Exception {

    Message message = createMessage(conversation, secondUser, "Another user's message");

    mockMvc
        .perform(
            delete(
                    "/api/conversations/{conversationId}/messages/{messageId}",
                    conversation.getId(),
                    message.getId())
                .with(authenticatedAs(firstUser.getEmail())))
        .andExpect(status().isForbidden());

    assertTrue(messageRepository.existsById(message.getId()));
  }

  // ROLE VALIDATION

  @Test
  void messagingEndpoints_shouldRejectReaderRole() throws Exception {

    mockMvc
        .perform(get("/api/conversations").with(authenticatedAs(firstUser.getEmail(), Role.READER)))
        .andExpect(status().isForbidden());
  }

  @Test
  void messagingEndpoints_shouldRejectDisabledUser() throws Exception {

    firstUser.setEnabled(false);
    userRepository.save(firstUser);

    mockMvc
        .perform(get("/api/conversations").with(authenticatedAs(firstUser.getEmail())))
        .andExpect(status().isForbidden());
  }

  @Test
  void createOrGetConversation_shouldReturnExistingConversationForReverseParticipants()
      throws Exception {

    mockMvc
        .perform(
            post("/api/conversations")
                .with(authenticatedAs(secondUser.getEmail()))
                .param("recipientUserId", firstUser.getId().toString()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(conversation.getId()))
        .andExpect(jsonPath("$.otherParticipantId").value(firstUser.getId()));
  }

  @Test
  void markMessageAsRead_shouldAllowMarkingAlreadyReadMessage() throws Exception {

    Message message = createMessage(conversation, secondUser, "Already read");

    message.setRead(true);
    messageRepository.save(message);

    mockMvc
        .perform(
            put(
                    "/api/conversations/{conversationId}/messages/{messageId}/read",
                    conversation.getId(),
                    message.getId())
                .with(authenticatedAs(firstUser.getEmail())))
        .andExpect(status().isNoContent());

    assertTrue(messageRepository.findById(message.getId()).orElseThrow().isRead());
  }

  @Test
  void deleteMessage_shouldReturnNotFoundForUnknownMessage() throws Exception {

    mockMvc
        .perform(
            delete(
                    "/api/conversations/{conversationId}/messages/{messageId}",
                    conversation.getId(),
                    999999L)
                .with(authenticatedAs(firstUser.getEmail())))
        .andExpect(status().isNotFound());
  }

  @Test
  void markMessageAsRead_shouldReturnNotFoundForUnknownMessage() throws Exception {

    mockMvc
        .perform(
            put(
                    "/api/conversations/{conversationId}/messages/{messageId}/read",
                    conversation.getId(),
                    999999L)
                .with(authenticatedAs(firstUser.getEmail())))
        .andExpect(status().isNotFound());
  }

  @Test
  void createOrGetConversation_shouldCreateConversationWhenCurrentUserHasLargerId()
      throws Exception {

    conversationRepository.deleteById(conversation.getId());
    conversationRepository.flush();

    mockMvc
        .perform(
            post("/api/conversations")
                .with(authenticatedAs(secondUser.getEmail()))
                .param("recipientUserId", firstUser.getId().toString()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.otherParticipantId").value(firstUser.getId()))
        .andExpect(jsonPath("$.otherParticipantUsername").value(firstUser.getUsername()));
  }

  @Test
  void getConversationMessages_shouldAllowSecondParticipant() throws Exception {

    createMessage(conversation, firstUser, "Hello from first user");

    mockMvc
        .perform(
            get("/api/conversations/{conversationId}/messages", conversation.getId())
                .with(authenticatedAs(secondUser.getEmail())))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.content.length()").value(1));
  }

  @Test
  void deleteMessage_shouldReturnNotFoundWhenMessageBelongsToAnotherConversation()
      throws Exception {

    Conversation anotherConversation = createConversation(firstUser, outsider);

    Message message =
        createMessage(anotherConversation, firstUser, "Message in another conversation");

    mockMvc
        .perform(
            delete(
                    "/api/conversations/{conversationId}/messages/{messageId}",
                    conversation.getId(),
                    message.getId())
                .with(authenticatedAs(firstUser.getEmail())))
        .andExpect(status().isNotFound());

    assertTrue(messageRepository.existsById(message.getId()));
  }

  @Test
  void markMessageAsRead_shouldReturnNotFoundWhenMessageBelongsToAnotherConversation()
      throws Exception {

    Conversation anotherConversation = createConversation(firstUser, outsider);

    Message message =
        createMessage(anotherConversation, outsider, "Message in another conversation");

    mockMvc
        .perform(
            put(
                    "/api/conversations/{conversationId}/messages/{messageId}/read",
                    conversation.getId(),
                    message.getId())
                .with(authenticatedAs(firstUser.getEmail())))
        .andExpect(status().isNotFound());

    assertFalse(messageRepository.findById(message.getId()).orElseThrow().isRead());
  }

  @Test
  void sendMessage_shouldRejectNullContentAtServiceLevel() {

    assertThrows(
        IllegalArgumentException.class,
        () -> messageService.sendMessage(firstUser.getEmail(), conversation.getId(), null));
  }

  @Test
  void sendMessage_shouldRejectContentExceedingMaximumLengthAtServiceLevel() {

    assertThrows(
        IllegalArgumentException.class,
        () ->
            messageService.sendMessage(
                firstUser.getEmail(), conversation.getId(), "a".repeat(2001)));
  }

  @Test
  void getMyConversations_shouldIncludeLastMessageDetails() throws Exception {

    createMessage(conversation, secondUser, "Latest message");

    mockMvc
        .perform(get("/api/conversations").with(authenticatedAs(firstUser.getEmail())))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].lastMessage").value("Latest message"))
        .andExpect(jsonPath("$[0].lastMessageAt").exists());
  }
}
