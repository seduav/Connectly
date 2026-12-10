package com.connectly.entity;

import static org.junit.jupiter.api.Assertions.*;

import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;

class ConversationTest {

  @Test
  void shouldAllowSettingParticipants() {
    Conversation conversation = new Conversation();

    User userOne = new User();
    userOne.setId(1L);

    User userTwo = new User();
    userTwo.setId(2L);

    conversation.setParticipantOne(userOne);
    conversation.setParticipantTwo(userTwo);

    assertSame(userOne, conversation.getParticipantOne());
    assertSame(userTwo, conversation.getParticipantTwo());
  }

  @Test
  void shouldInitializeTimestampsOnCreate() {
    Conversation conversation = new Conversation();

    LocalDateTime before = LocalDateTime.now();

    conversation.onCreate();

    LocalDateTime after = LocalDateTime.now();

    assertNotNull(conversation.getCreatedAt());
    assertNotNull(conversation.getUpdatedAt());

    assertEquals(conversation.getCreatedAt(), conversation.getUpdatedAt());

    assertFalse(conversation.getCreatedAt().isBefore(before));
    assertFalse(conversation.getCreatedAt().isAfter(after));
  }

  @Test
  void shouldUpdateUpdatedAtOnUpdate() throws InterruptedException {
    Conversation conversation = new Conversation();

    conversation.onCreate();

    LocalDateTime originalCreatedAt = conversation.getCreatedAt();
    LocalDateTime originalUpdatedAt = conversation.getUpdatedAt();

    Thread.sleep(2);

    conversation.onUpdate();

    assertEquals(originalCreatedAt, conversation.getCreatedAt());
    assertTrue(conversation.getUpdatedAt().isAfter(originalUpdatedAt));
  }

  @Test
  void shouldAllowNullParticipants() {
    Conversation conversation = new Conversation();

    assertDoesNotThrow(() -> conversation.setParticipantOne(null));
    assertDoesNotThrow(() -> conversation.setParticipantTwo(null));

    assertNull(conversation.getParticipantOne());
    assertNull(conversation.getParticipantTwo());
  }
}
