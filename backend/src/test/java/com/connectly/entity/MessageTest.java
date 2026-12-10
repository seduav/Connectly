package com.connectly.entity;

import static org.junit.jupiter.api.Assertions.*;

import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;

class MessageTest {

  @Test
  void shouldAllowSettingConversation() {
    Message message = new Message();
    Conversation conversation = new Conversation();

    message.setConversation(conversation);

    assertSame(conversation, message.getConversation());
  }

  @Test
  void shouldAllowSettingSender() {
    Message message = new Message();
    User sender = new User();

    message.setSender(sender);

    assertSame(sender, message.getSender());
  }

  @Test
  void shouldAllowSettingContent() {
    Message message = new Message();

    message.setContent("Hello!");

    assertEquals("Hello!", message.getContent());
  }

  @Test
  void shouldInitializeReadStatusAsFalse() {
    Message message = new Message();

    assertFalse(message.isRead());
  }

  @Test
  void shouldAllowUpdatingReadStatus() {
    Message message = new Message();

    message.setRead(true);

    assertTrue(message.isRead());
  }

  @Test
  void shouldInitializeTimestampOnCreate() {
    Message message = new Message();

    LocalDateTime before = LocalDateTime.now();

    message.onCreate();

    LocalDateTime after = LocalDateTime.now();

    assertNotNull(message.getCreatedAt());
    assertFalse(message.getCreatedAt().isBefore(before));
    assertFalse(message.getCreatedAt().isAfter(after));
  }

  @Test
  void shouldAllowNullConversationAndSender() {
    Message message = new Message();

    assertDoesNotThrow(() -> message.setConversation(null));
    assertDoesNotThrow(() -> message.setSender(null));

    assertNull(message.getConversation());
    assertNull(message.getSender());
  }
}
