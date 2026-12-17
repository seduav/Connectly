package com.connectly.dto.response;

import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ProfileResponse {

  private String firstName;

  private String lastName;

  private String bio;

  private boolean profilePictureAvailable;

  private String profilePictureUrl;

  private LocalDate dateOfBirth;
}
