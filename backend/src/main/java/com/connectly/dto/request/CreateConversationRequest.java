package com.connectly.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CreateConversationRequest {

  @NotNull(message = "Recipient user ID is required")
  @Positive(message = "Recipient user ID must be positive")
  private Long recipientUserId;
}
