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
public class MessageResponse {

  private Long id;

  private Long conversationId;

  private Long senderId;

  private String senderUsername;

  private String content;

  private boolean read;

  private LocalDateTime createdAt;
}
