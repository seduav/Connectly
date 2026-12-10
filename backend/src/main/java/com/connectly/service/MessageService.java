package com.connectly.service;

import com.connectly.dto.response.ConversationResponse;
import com.connectly.dto.response.MessageResponse;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface MessageService {

  ConversationResponse createOrGetConversation(String currentUserEmail, Long recipientUserId);

  List<ConversationResponse> getMyConversations(String currentUserEmail);

  Page<MessageResponse> getConversationMessages(
      String currentUserEmail, Long conversationId, Pageable pageable);

  MessageResponse sendMessage(String currentUserEmail, Long conversationId, String content);

  void markMessageAsRead(String currentUserEmail, Long conversationId, Long messageId);

  long getUnreadMessageCount(String currentUserEmail);

  void deleteMessage(String currentUserEmail, Long conversationId, Long messageId);
}
