package com.connectly.mapper;

import static org.junit.jupiter.api.Assertions.*;

import com.connectly.dto.response.MessageResponse;
import com.connectly.entity.Conversation;
import com.connectly.entity.Message;
import com.connectly.entity.User;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;

class MessageMapperTest {

  private final MessageMapper mapper = Mappers.getMapper(MessageMapper.class);

  @Test
  void toMessageResponse_shouldReturnNullWhenMessageIsNull() {
    assertNull(mapper.toMessageResponse(null));
  }

  @Test
  void toMessageResponse_shouldMapMessageSuccessfully() {
    User sender = new User();
    sender.setId(1L);
    sender.setUsername("john");

    Conversation conversation = new Conversation();
    conversation.setId(10L);

    Message message = new Message();
    message.setId(100L);
    message.setConversation(conversation);
    message.setSender(sender);
    message.setContent("Hello Connectly!");
    message.setRead(false);

    MessageResponse response = mapper.toMessageResponse(message);

    assertNotNull(response);
    assertEquals(100L, response.getId());
    assertEquals(10L, response.getConversationId());
    assertEquals(1L, response.getSenderId());
    assertEquals("john", response.getSenderUsername());
    assertEquals("Hello Connectly!", response.getContent());
    assertFalse(response.isRead());
  }

  @Test
  void toMessageResponse_shouldMapReadMessage() {
    Message message = new Message();
    message.setRead(true);

    MessageResponse response = mapper.toMessageResponse(message);

    assertNotNull(response);
    assertTrue(response.isRead());
  }
}
