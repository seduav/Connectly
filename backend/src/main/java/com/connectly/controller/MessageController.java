package com.connectly.controller;

import com.connectly.dto.response.ConversationResponse;
import com.connectly.dto.response.MessageResponse;
import com.connectly.service.MessageService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Validated
@PreAuthorize("hasAnyRole('OPERATOR', 'ADMIN')")
public class MessageController {

  private final MessageService messageService;

  @PostMapping("/conversations")
  public ResponseEntity<ConversationResponse> createOrGetConversation(
      @AuthenticationPrincipal Jwt jwt, @RequestParam Long recipientUserId) {

    return ResponseEntity.ok(
        messageService.createOrGetConversation(jwt.getSubject(), recipientUserId));
  }

  @GetMapping("/conversations")
  public ResponseEntity<List<ConversationResponse>> getMyConversations(
      @AuthenticationPrincipal Jwt jwt) {

    return ResponseEntity.ok(messageService.getMyConversations(jwt.getSubject()));
  }

  @GetMapping("/conversations/{conversationId}/messages")
  public ResponseEntity<Page<MessageResponse>> getConversationMessages(
      @AuthenticationPrincipal Jwt jwt, @PathVariable Long conversationId, Pageable pageable) {

    return ResponseEntity.ok(
        messageService.getConversationMessages(jwt.getSubject(), conversationId, pageable));
  }

  @PostMapping("/conversations/{conversationId}/messages")
  public ResponseEntity<MessageResponse> sendMessage(
      @AuthenticationPrincipal Jwt jwt,
      @PathVariable Long conversationId,
      @Valid @RequestBody SendMessageRequest request) {

    MessageResponse response =
        messageService.sendMessage(jwt.getSubject(), conversationId, request.content());

    return ResponseEntity.status(HttpStatus.CREATED).body(response);
  }

  @PutMapping("/conversations/{conversationId}/messages/{messageId}/read")
  public ResponseEntity<Void> markMessageAsRead(
      @AuthenticationPrincipal Jwt jwt,
      @PathVariable Long conversationId,
      @PathVariable Long messageId) {

    messageService.markMessageAsRead(jwt.getSubject(), conversationId, messageId);

    return ResponseEntity.noContent().build();
  }

  @DeleteMapping("/conversations/{conversationId}/messages/{messageId}")
  public ResponseEntity<Void> deleteMessage(
      @AuthenticationPrincipal Jwt jwt,
      @PathVariable Long conversationId,
      @PathVariable Long messageId) {

    messageService.deleteMessage(jwt.getSubject(), conversationId, messageId);

    return ResponseEntity.noContent().build();
  }

  @GetMapping("/messages/unread/count")
  public ResponseEntity<Long> getUnreadMessageCount(@AuthenticationPrincipal Jwt jwt) {

    return ResponseEntity.ok(messageService.getUnreadMessageCount(jwt.getSubject()));
  }

  public record SendMessageRequest(
      @NotBlank(message = "Message content is required")
          @Size(max = 2000, message = "Message cannot exceed 2000 characters")
          String content) {}
}
