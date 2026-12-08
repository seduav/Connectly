package com.connectly.dto.response;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.Map;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ErrorResponse {

  private LocalDateTime timestamp;

  private int status;

  private String error;

  private String code;

  private String message;

  private String path;

  private Map<String, String> validationErrors = Collections.emptyMap();
}
