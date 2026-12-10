package com.connectly.repository;

import static org.junit.jupiter.api.Assertions.*;

import com.connectly.entity.Conversation;
import com.connectly.entity.User;
import com.connectly.enums.Role;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase.Replace;
import org.springframework.test.context.ActiveProfiles;

@DataJpaTest
@ActiveProfiles("test")
@AutoConfigureTestDatabase(replace = Replace.NONE)
class ConversationRepositoryTest {

  @Autowired private ConversationRepository conversationRepository;

  @Autowired private UserRepository userRepository;

  private User userOne;
  private User userTwo;
  private User userThree;

  @BeforeEach
  void setUp() {

    conversationRepository.deleteAll();
    userRepository.deleteAll();

    userOne = createUser("userone", "userone@example.com");
    userTwo = createUser("usertwo", "usertwo@example.com");
    userThree = createUser("userthree", "userthree@example.com");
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

    // Maintain participant_one_id < participant_two_id.
    if (first.getId() < second.getId()) {
      conversation.setParticipantOne(first);
      conversation.setParticipantTwo(second);
    } else {
      conversation.setParticipantOne(second);
      conversation.setParticipantTwo(first);
    }

    return conversationRepository.save(conversation);
  }

  @Test
  void save_shouldPersistConversationSuccessfully() {

    Conversation conversation = createConversation(userOne, userTwo);

    assertNotNull(conversation.getId());
    assertNotNull(conversation.getCreatedAt());
    assertNotNull(conversation.getUpdatedAt());
  }

  @Test
  void findByParticipantOneIdAndParticipantTwoId_shouldFindConversation() {

    createConversation(userOne, userTwo);

    Optional<Conversation> result =
        conversationRepository.findByParticipantOne_IdAndParticipantTwo_Id(
            userOne.getId(), userTwo.getId());

    assertTrue(result.isPresent());
  }

  @Test
  void findByParticipantOneIdAndParticipantTwoId_shouldReturnEmptyWhenConversationDoesNotExist() {

    Optional<Conversation> result =
        conversationRepository.findByParticipantOne_IdAndParticipantTwo_Id(
            userOne.getId(), userTwo.getId());

    assertTrue(result.isEmpty());
  }

  @Test
  void findByParticipantOneIdOrParticipantTwoId_shouldReturnAllUserConversations() {

    createConversation(userOne, userTwo);
    createConversation(userOne, userThree);

    List<Conversation> result =
        conversationRepository.findByParticipantOne_IdOrParticipantTwo_IdOrderByUpdatedAtDesc(
            userOne.getId(), userOne.getId());

    assertEquals(2, result.size());
  }

  @Test
  void findByParticipantOneIdOrParticipantTwoId_shouldReturnEmptyWhenUserHasNoConversations() {

    List<Conversation> result =
        conversationRepository.findByParticipantOne_IdOrParticipantTwo_IdOrderByUpdatedAtDesc(
            userThree.getId(), userThree.getId());

    assertTrue(result.isEmpty());
  }
}
