package com.connectly.service.impl;

import com.connectly.dto.response.ConversationResponse;
import com.connectly.dto.response.MessageResponse;
import com.connectly.entity.Conversation;
import com.connectly.entity.Message;
import com.connectly.entity.Profile;
import com.connectly.entity.User;
import com.connectly.exception.ConversationNotFoundException;
import com.connectly.exception.MessageNotFoundException;
import com.connectly.exception.UserNotFoundException;
import com.connectly.mapper.MessageMapper;
import com.connectly.repository.ConversationRepository;
import com.connectly.repository.MessageRepository;
import com.connectly.repository.UserRepository;
import com.connectly.service.MessageService;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MessageServiceImpl implements MessageService {

  private final ConversationRepository conversationRepository;
  private final MessageRepository messageRepository;
  private final UserRepository userRepository;
  private final MessageMapper messageMapper;

  @Override
  @Transactional
  public ConversationResponse createOrGetConversation(
      String currentUserEmail, Long recipientUserId) {

    User currentUser = findUserByEmail(currentUserEmail);
    User recipient = findUserById(recipientUserId);

    validateActiveUser(currentUser);
    validateActiveUser(recipient);

    if (currentUser.getId().equals(recipient.getId())) {
      throw new IllegalArgumentException("You cannot create a conversation with yourself");
    }

    Long participantOneId = Math.min(currentUser.getId(), recipient.getId());
    Long participantTwoId = Math.max(currentUser.getId(), recipient.getId());

    Conversation conversation =
        conversationRepository
            .findByParticipantOne_IdAndParticipantTwo_Id(participantOneId, participantTwoId)
            .orElseGet(
                () -> {
                  Conversation newConversation = new Conversation();

                  newConversation.setParticipantOne(
                      participantOneId.equals(currentUser.getId()) ? currentUser : recipient);

                  newConversation.setParticipantTwo(
                      participantTwoId.equals(currentUser.getId()) ? currentUser : recipient);

                  return conversationRepository.save(newConversation);
                });

    return toConversationResponse(conversation, currentUser);
  }

  @Override
  public List<ConversationResponse> getMyConversations(String currentUserEmail) {

    User currentUser = findUserByEmail(currentUserEmail);

    validateActiveUser(currentUser);

    return conversationRepository
        .findByParticipantOne_IdOrParticipantTwo_IdOrderByUpdatedAtDesc(
            currentUser.getId(), currentUser.getId())
        .stream()
        .map(conversation -> toConversationResponse(conversation, currentUser))
        .toList();
  }

  @Override
  public Page<MessageResponse> getConversationMessages(
      String currentUserEmail, Long conversationId, Pageable pageable) {

    User currentUser = findUserByEmail(currentUserEmail);

    validateActiveUser(currentUser);

    Conversation conversation = findConversationById(conversationId);

    validateParticipant(conversation, currentUser);

    return messageRepository
        .findByConversation_IdOrderByCreatedAtDesc(conversationId, pageable)
        .map(messageMapper::toMessageResponse);
  }

  @Override
  @Transactional
  public MessageResponse sendMessage(String currentUserEmail, Long conversationId, String content) {

    User currentUser = findUserByEmail(currentUserEmail);

    validateActiveUser(currentUser);

    Conversation conversation = findConversationById(conversationId);

    validateParticipant(conversation, currentUser);

    User recipient = getOtherParticipant(conversation, currentUser);

    validateActiveUser(recipient);

    if (content == null || content.isBlank()) {
      throw new IllegalArgumentException("Message content cannot be empty");
    }

    String normalizedContent = content.trim();

    if (normalizedContent.length() > 2000) {
      throw new IllegalArgumentException("Message cannot exceed 2000 characters");
    }

    Message message = new Message();

    message.setConversation(conversation);
    message.setSender(currentUser);
    message.setContent(normalizedContent);
    message.setRead(false);

    conversation.setUpdatedAt(LocalDateTime.now());

    Message savedMessage = messageRepository.save(message);

    return messageMapper.toMessageResponse(savedMessage);
  }

  @Override
  @Transactional
  public void markMessageAsRead(String currentUserEmail, Long conversationId, Long messageId) {

    User currentUser = findUserByEmail(currentUserEmail);

    validateActiveUser(currentUser);

    Conversation conversation = findConversationById(conversationId);

    validateParticipant(conversation, currentUser);

    Message message = findMessageById(messageId);

    if (!message.getConversation().getId().equals(conversationId)) {
      throw new MessageNotFoundException("Message not found in conversation: " + conversationId);
    }

    if (message.getSender().getId().equals(currentUser.getId())) {
      throw new AccessDeniedException("You cannot mark your own message as read");
    }

    message.setRead(true);
  }

  @Override
  public long getUnreadMessageCount(String currentUserEmail) {

    User currentUser = findUserByEmail(currentUserEmail);

    validateActiveUser(currentUser);

    List<Conversation> conversations =
        conversationRepository.findByParticipantOne_IdOrParticipantTwo_IdOrderByUpdatedAtDesc(
            currentUser.getId(), currentUser.getId());

    return conversations.stream()
        .mapToLong(
            conversation ->
                messageRepository.countByConversation_IdAndSender_IdNotAndReadFalse(
                    conversation.getId(), currentUser.getId()))
        .sum();
  }

  @Override
  @Transactional
  public void deleteMessage(String currentUserEmail, Long conversationId, Long messageId) {

    User currentUser = findUserByEmail(currentUserEmail);

    validateActiveUser(currentUser);

    Conversation conversation = findConversationById(conversationId);

    validateParticipant(conversation, currentUser);

    Message message = findMessageById(messageId);

    if (!message.getConversation().getId().equals(conversationId)) {
      throw new MessageNotFoundException("Message not found in conversation: " + conversationId);
    }

    if (!message.getSender().getId().equals(currentUser.getId())) {
      throw new AccessDeniedException("You can only delete your own messages");
    }

    messageRepository.delete(message);
  }

  private ConversationResponse toConversationResponse(Conversation conversation, User currentUser) {

    User otherParticipant = getOtherParticipant(conversation, currentUser);

    Message lastMessage =
        messageRepository
            .findTopByConversation_IdOrderByCreatedAtDesc(conversation.getId())
            .orElse(null);

    Profile profile = otherParticipant.getProfile();

    String profilePictureUrl =
        profile != null && profile.getProfilePicture() != null
            ? "/api/users/" + otherParticipant.getId() + "/profile/picture"
            : null;

    long unreadCount =
        messageRepository.countByConversation_IdAndSender_IdNotAndReadFalse(
            conversation.getId(), currentUser.getId());

    return new ConversationResponse(
        conversation.getId(),
        otherParticipant.getId(),
        otherParticipant.getUsername(),
        profilePictureUrl,
        lastMessage != null ? lastMessage.getContent() : null,
        lastMessage != null ? lastMessage.getCreatedAt() : null,
        conversation.getUpdatedAt(),
        unreadCount);
  }

  private User getOtherParticipant(Conversation conversation, User currentUser) {

    if (conversation.getParticipantOne().getId().equals(currentUser.getId())) {
      return conversation.getParticipantTwo();
    }

    return conversation.getParticipantOne();
  }

  private void validateParticipant(Conversation conversation, User currentUser) {

    Long currentUserId = currentUser.getId();

    boolean isParticipant =
        conversation.getParticipantOne().getId().equals(currentUserId)
            || conversation.getParticipantTwo().getId().equals(currentUserId);

    if (!isParticipant) {
      throw new AccessDeniedException("You are not authorized to access this conversation");
    }
  }

  private void validateActiveUser(User user) {

    if (!user.isEnabled()) {
      throw new AccessDeniedException("Disabled users cannot access messaging functionality");
    }
  }

  private Conversation findConversationById(Long conversationId) {

    return conversationRepository
        .findById(conversationId)
        .orElseThrow(
            () ->
                new ConversationNotFoundException(
                    "Conversation not found with ID: " + conversationId));
  }

  private Message findMessageById(Long messageId) {

    return messageRepository
        .findById(messageId)
        .orElseThrow(() -> new MessageNotFoundException("Message not found with ID: " + messageId));
  }

  private User findUserById(Long userId) {

    return userRepository
        .findById(userId)
        .orElseThrow(() -> new UserNotFoundException("User not found with ID: " + userId));
  }

  private User findUserByEmail(String email) {

    return userRepository
        .findByEmail(email.trim().toLowerCase(Locale.ROOT))
        .orElseThrow(() -> new UserNotFoundException("User not found"));
  }
}
