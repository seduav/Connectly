package com.connectly.mapper;

import static org.junit.jupiter.api.Assertions.*;

import com.connectly.dto.response.ProfileResponse;
import com.connectly.dto.response.RegistrationResponse;
import com.connectly.dto.response.UserResponse;
import com.connectly.entity.Image;
import com.connectly.entity.Profile;
import com.connectly.entity.User;
import com.connectly.enums.Role;
import java.time.LocalDate;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;

class UserMapperTest {

  private final UserMapper userMapper = Mappers.getMapper(UserMapper.class);

  private Image createImage() {
    Image image = new Image();
    image.setId(10L);
    image.setContentType("image/jpeg");
    image.setFileSize(1024);
    return image;
  }

  private User createUser() {
    User user = new User();
    user.setId(1L);
    user.setUsername("john123");
    user.setEmail("john@example.com");
    user.setRole(Role.OPERATOR);
    user.setEnabled(true);
    user.setCreatedAt(LocalDateTime.of(2025, 1, 1, 10, 0));
    return user;
  }

  private Profile createProfile() {
    Profile profile = new Profile();
    profile.setFirstName("John");
    profile.setLastName("Smith");
    profile.setBio("Developer");
    profile.setProfilePicture(createImage());
    profile.setDateOfBirth(LocalDate.of(2000, 5, 15));
    return profile;
  }

  @Test
  void toProfileResponse_shouldMapProfileSuccessfully() {

    User user = createUser();

    Profile profile = createProfile();
    profile.setUser(user);
    user.setProfile(profile);

    ProfileResponse response = userMapper.toProfileResponse(profile);

    assertNotNull(response);
    assertEquals("John", response.getFirstName());
    assertEquals("Smith", response.getLastName());
    assertEquals("Developer", response.getBio());

    assertTrue(response.isProfilePictureAvailable());
    assertEquals("/api/users/1/profile/picture", response.getProfilePictureUrl());

    assertEquals(LocalDate.of(2000, 5, 15), response.getDateOfBirth());
  }

  @Test
  void toProfileResponse_shouldReturnNullWhenProfileIsNull() {
    assertNull(userMapper.toProfileResponse(null));
  }

  @Test
  void toProfileResponse_shouldHandleMissingPicture() {

    Profile profile = new Profile();
    profile.setFirstName("John");

    ProfileResponse response = userMapper.toProfileResponse(profile);

    assertNotNull(response);
    assertFalse(response.isProfilePictureAvailable());
    assertNull(response.getProfilePictureUrl());
  }

  @Test
  void toUserResponse_shouldMapUserSuccessfully() {

    User user = createUser();
    Profile profile = createProfile();
    user.setProfile(profile);

    UserResponse response = userMapper.toUserResponse(user);

    assertNotNull(response);
    assertEquals(1L, response.getId());
    assertEquals("john123", response.getUsername());
    assertEquals("john@example.com", response.getEmail());
    assertEquals(Role.OPERATOR, response.getRole());
    assertTrue(response.isEnabled());
    assertEquals(user.getCreatedAt(), response.getCreatedAt());

    assertNotNull(response.getProfile());
    assertEquals("John", response.getProfile().getFirstName());
    assertEquals("Smith", response.getProfile().getLastName());
    assertEquals("Developer", response.getProfile().getBio());
    assertTrue(response.getProfile().isProfilePictureAvailable());
  }

  @Test
  void toUserResponse_shouldReturnNullWhenUserIsNull() {
    assertNull(userMapper.toUserResponse(null));
  }

  @Test
  void toUserResponse_shouldHandleMissingProfile() {

    User user = createUser();
    user.setProfile(null);

    UserResponse response = userMapper.toUserResponse(user);

    assertNotNull(response);
    assertNull(response.getProfile());
  }

  @Test
  void toRegistrationResponse_shouldMapUserSuccessfully() {

    User user = createUser();

    RegistrationResponse response = userMapper.toRegistrationResponse(user);

    assertNotNull(response);
    assertEquals(1L, response.getId());
    assertEquals("john123", response.getUsername());
    assertEquals("john@example.com", response.getEmail());
    assertEquals(Role.OPERATOR, response.getRole());
    assertEquals("Registration successful", response.getMessage());
  }

  @Test
  void toRegistrationResponse_shouldReturnNullWhenUserIsNull() {
    assertNull(userMapper.toRegistrationResponse(null));
  }

  @Test
  void toCurrentUserResponse_shouldMapUserWithProfile() {

    User user = createUser();
    Profile profile = createProfile();
    user.setProfile(profile);

    var response = userMapper.toCurrentUserResponse(user);

    assertNotNull(response);
    assertEquals(1L, response.getId());
    assertEquals("john123", response.getUsername());
    assertEquals("john@example.com", response.getEmail());
    assertEquals(Role.OPERATOR, response.getRole());
    assertEquals("John", response.getFirstName());
    assertEquals("Smith", response.getLastName());
    assertEquals("Developer", response.getBio());
    assertEquals("/api/users/1/profile/picture", response.getProfilePictureUrl());
    assertEquals(LocalDate.of(2000, 5, 15), response.getDateOfBirth());
  }

  @Test
  void toCurrentUserResponse_shouldHandleMissingProfile() {

    User user = createUser();
    user.setProfile(null);

    var response = userMapper.toCurrentUserResponse(user);

    assertNotNull(response);
    assertNull(response.getFirstName());
    assertNull(response.getLastName());
    assertNull(response.getBio());
    assertNull(response.getProfilePictureUrl());
    assertNull(response.getDateOfBirth());
  }

  @Test
  void toCurrentUserResponse_shouldHandleMissingPicture() {

    User user = createUser();
    Profile profile = createProfile();
    profile.setProfilePicture(null);
    user.setProfile(profile);

    var response = userMapper.toCurrentUserResponse(user);

    assertNotNull(response);
    assertNull(response.getProfilePictureUrl());
  }

  @Test
  void toUserSuggestionResponse_shouldMapUserWithProfile() {

    User user = createUser();
    user.setProfile(createProfile());

    var response = userMapper.toUserSuggestionResponse(user);

    assertNotNull(response);
    assertEquals(1L, response.getId());
    assertEquals("john123", response.getUsername());
    assertEquals("John", response.getFirstName());
    assertEquals("Smith", response.getLastName());
    assertEquals("/api/users/1/profile/picture", response.getProfilePictureUrl());
  }

  @Test
  void toUserSuggestionResponse_shouldHandleMissingProfile() {

    User user = createUser();
    user.setProfile(null);

    var response = userMapper.toUserSuggestionResponse(user);

    assertNotNull(response);
    assertNull(response.getFirstName());
    assertNull(response.getLastName());
    assertNull(response.getProfilePictureUrl());
  }

  @Test
  void toUserSuggestionResponse_shouldHandleMissingPicture() {

    User user = createUser();
    Profile profile = createProfile();
    profile.setProfilePicture(null);
    user.setProfile(profile);

    var response = userMapper.toUserSuggestionResponse(user);

    assertNotNull(response);
    assertEquals("John", response.getFirstName());
    assertEquals("Smith", response.getLastName());
    assertNull(response.getProfilePictureUrl());
  }
}
