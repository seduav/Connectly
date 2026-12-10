package com.connectly.dto.response;

import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ConversationResponse {

  private Long id;

  private Long otherParticipantId;

  private String otherParticipantUsername;

  private String otherParticipantProfilePictureUrl;

  private String lastMessage;

  private LocalDateTime lastMessageAt;

  private LocalDateTime updatedAt;

  private long unreadCount;
}
