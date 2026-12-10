package com.connectly.repository;

import static org.junit.jupiter.api.Assertions.*;

import com.connectly.entity.Conversation;
import com.connectly.entity.Message;
import com.connectly.entity.User;
import com.connectly.enums.Role;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase.Replace;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;

@DataJpaTest
@ActiveProfiles("test")
@AutoConfigureTestDatabase(replace = Replace.NONE)
class MessageRepositoryTest {

  @Autowired private MessageRepository messageRepository;

  @Autowired private ConversationRepository conversationRepository;

  @Autowired private UserRepository userRepository;

  private User userOne;
  private User userTwo;
  private User userThree;

  private Conversation conversation;
  private Conversation anotherConversation;

  @BeforeEach
  void setUp() {

    messageRepository.deleteAll();
    conversationRepository.deleteAll();
    userRepository.deleteAll();

    userOne = createUser("userone", "userone@example.com");
    userTwo = createUser("usertwo", "usertwo@example.com");
    userThree = createUser("userthree", "userthree@example.com");

    conversation = createConversation(userOne, userTwo);
    anotherConversation = createConversation(userOne, userThree);
  }

  private User createUser(String username, String email) {

    User user = new User();

    user.setUsername(username);
    user.setEmail(email);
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

  private Message createMessage(
      Conversation conversation, User sender, String content, boolean read) {

    Message message = new Message();

    message.setConversation(conversation);
    message.setSender(sender);
    message.setContent(content);
    message.setRead(read);

    return messageRepository.saveAndFlush(message);
  }

  @Test
  void save_shouldPersistMessageSuccessfully() {

    Message message = createMessage(conversation, userOne, "Hello Connectly!", false);

    assertNotNull(message.getId());
    assertNotNull(message.getCreatedAt());
    assertEquals("Hello Connectly!", message.getContent());
    assertEquals(userOne.getId(), message.getSender().getId());
    assertEquals(conversation.getId(), message.getConversation().getId());
    assertFalse(message.isRead());
  }

  @Test
  void findByConversationId_shouldReturnMessagesInDescendingOrder() {

    Message first = createMessage(conversation, userOne, "First message", false);
    Message second = createMessage(conversation, userTwo, "Second message", false);

    Page<Message> result =
        messageRepository.findByConversation_IdOrderByCreatedAtDesc(
            conversation.getId(), PageRequest.of(0, 10));

    assertEquals(2, result.getTotalElements());

    assertTrue(
        result
                .getContent()
                .get(0)
                .getCreatedAt()
                .compareTo(result.getContent().get(1).getCreatedAt())
            >= 0);
  }

  @Test
  void findByConversationId_shouldReturnOnlyMessagesFromRequestedConversation() {

    createMessage(conversation, userOne, "First conversation", false);
    createMessage(anotherConversation, userOne, "Second conversation", false);

    Page<Message> result =
        messageRepository.findByConversation_IdOrderByCreatedAtDesc(
            conversation.getId(), PageRequest.of(0, 10));

    assertEquals(1, result.getTotalElements());
    assertEquals("First conversation", result.getContent().get(0).getContent());
  }

  @Test
  void findByConversationId_shouldReturnEmptyPageWhenNoMessagesExist() {

    Page<Message> result =
        messageRepository.findByConversation_IdOrderByCreatedAtDesc(
            conversation.getId(), PageRequest.of(0, 10));

    assertTrue(result.isEmpty());
    assertEquals(0, result.getTotalElements());
  }

  @Test
  void findByConversationId_shouldSupportPagination() {

    createMessage(conversation, userOne, "First message", false);
    createMessage(conversation, userTwo, "Second message", false);
    createMessage(conversation, userOne, "Third message", false);

    Page<Message> firstPage =
        messageRepository.findByConversation_IdOrderByCreatedAtDesc(
            conversation.getId(), PageRequest.of(0, 2));

    Page<Message> secondPage =
        messageRepository.findByConversation_IdOrderByCreatedAtDesc(
            conversation.getId(), PageRequest.of(1, 2));

    assertEquals(2, firstPage.getContent().size());
    assertEquals(1, secondPage.getContent().size());
    assertEquals(3, firstPage.getTotalElements());
    assertEquals(2, firstPage.getTotalPages());
  }

  @Test
  void findTopByConversationId_shouldReturnLatestMessage() {

    createMessage(conversation, userOne, "First message", false);
    Message latest = createMessage(conversation, userTwo, "Latest message", false);

    Optional<Message> result =
        messageRepository.findTopByConversation_IdOrderByCreatedAtDesc(conversation.getId());

    assertTrue(result.isPresent());
    assertEquals(latest.getId(), result.get().getId());
  }

  @Test
  void findTopByConversationId_shouldReturnEmptyWhenNoMessagesExist() {

    Optional<Message> result =
        messageRepository.findTopByConversation_IdOrderByCreatedAtDesc(conversation.getId());

    assertTrue(result.isEmpty());
  }

  @Test
  void countUnreadMessages_shouldReturnCorrectCount() {

    createMessage(conversation, userTwo, "Unread one", false);
    createMessage(conversation, userTwo, "Unread two", false);
    createMessage(conversation, userTwo, "Read message", true);
    createMessage(conversation, userOne, "Own unread message", false);

    long result =
        messageRepository.countByConversation_IdAndSender_IdNotAndReadFalse(
            conversation.getId(), userOne.getId());

    assertEquals(2, result);
  }

  @Test
  void countUnreadMessages_shouldReturnZeroWhenNoUnreadMessagesExist() {

    createMessage(conversation, userTwo, "Read message", true);
    createMessage(conversation, userOne, "Own message", false);

    long result =
        messageRepository.countByConversation_IdAndSender_IdNotAndReadFalse(
            conversation.getId(), userOne.getId());

    assertEquals(0, result);
  }

  @Test
  void countUnreadMessages_shouldNotCountMessagesFromAnotherConversation() {

    createMessage(anotherConversation, userTwo, "Other conversation", false);

    long result =
        messageRepository.countByConversation_IdAndSender_IdNotAndReadFalse(
            conversation.getId(), userOne.getId());

    assertEquals(0, result);
  }
}
