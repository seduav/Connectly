package com.connectly.service.impl;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

import com.connectly.dto.request.ProfileUpdateRequest;
import com.connectly.dto.request.RegistrationRequest;
import com.connectly.dto.response.CurrentUserResponse;
import com.connectly.dto.response.ProfilePictureResponse;
import com.connectly.dto.response.ProfileResponse;
import com.connectly.dto.response.PublicProfileResponse;
import com.connectly.dto.response.RegistrationResponse;
import com.connectly.dto.response.UserResponse;
import com.connectly.dto.response.UserSuggestionResponse;
import com.connectly.entity.Image;
import com.connectly.entity.Profile;
import com.connectly.entity.User;
import com.connectly.enums.Role;
import com.connectly.exception.DuplicateEmailException;
import com.connectly.exception.DuplicateUsernameException;
import com.connectly.exception.UserNotFoundException;
import com.connectly.mapper.UserMapper;
import com.connectly.repository.CommentRepository;
import com.connectly.repository.PostLikeRepository;
import com.connectly.repository.PostRepository;
import com.connectly.repository.UserRepository;
import com.connectly.service.ImageValidationService;
import java.io.IOException;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.multipart.MultipartFile;

@ExtendWith(MockitoExtension.class)
class UserServiceImplTest {

  @Mock private UserRepository userRepository;

  @Mock private PasswordEncoder passwordEncoder;

  @Mock private UserMapper userMapper;

  @Mock private PostRepository postRepository;

  @Mock private CommentRepository commentRepository;

  @Mock private PostLikeRepository postLikeRepository;

  @Mock private ImageValidationService imageValidationService;

  @InjectMocks private UserServiceImpl userService;

  // ==========================================
  // REGISTRATION TESTS
  // ==========================================

  @Test
  void registerUser_shouldRegisterUserSuccessfully() {

    RegistrationRequest request =
        new RegistrationRequest("john123", "JOHN@example.com", "Password123", "John", "Smith");

    RegistrationResponse expectedResponse =
        new RegistrationResponse(
            1L, "john123", "john@example.com", Role.OPERATOR, "Registration successful");

    when(userRepository.existsByEmail("john@example.com")).thenReturn(false);
    when(userRepository.existsByUsername("john123")).thenReturn(false);
    when(passwordEncoder.encode("Password123")).thenReturn("encodedPassword");

    when(userRepository.save(any(User.class)))
        .thenAnswer(
            invocation -> {
              User user = invocation.getArgument(0);
              user.setId(1L);
              return user;
            });

    when(userMapper.toRegistrationResponse(any(User.class))).thenReturn(expectedResponse);

    RegistrationResponse actualResponse = userService.registerUser(request);

    assertNotNull(actualResponse);
    assertEquals(1L, actualResponse.getId());
    assertEquals("john123", actualResponse.getUsername());
    assertEquals("john@example.com", actualResponse.getEmail());
    assertEquals(Role.OPERATOR, actualResponse.getRole());

    ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
    verify(userRepository).save(userCaptor.capture());

    User savedUser = userCaptor.getValue();

    assertEquals("john123", savedUser.getUsername());
    assertEquals("john@example.com", savedUser.getEmail());
    assertEquals("encodedPassword", savedUser.getPassword());
    assertEquals(Role.OPERATOR, savedUser.getRole());
    assertTrue(savedUser.isEnabled());

    assertNotNull(savedUser.getProfile());
    assertEquals("John", savedUser.getProfile().getFirstName());
    assertEquals("Smith", savedUser.getProfile().getLastName());
    assertSame(savedUser, savedUser.getProfile().getUser());

    verify(passwordEncoder).encode("Password123");
    verify(userMapper).toRegistrationResponse(savedUser);
  }

  @Test
  void registerUser_shouldThrowExceptionWhenEmailExists() {

    RegistrationRequest request =
        new RegistrationRequest("john123", "john@example.com", "Password123", "John", "Smith");

    when(userRepository.existsByEmail("john@example.com")).thenReturn(true);

    assertThrows(DuplicateEmailException.class, () -> userService.registerUser(request));

    verify(userRepository, never()).save(any(User.class));
    verify(passwordEncoder, never()).encode(anyString());
    verifyNoInteractions(userMapper);
  }

  @Test
  void registerUser_shouldThrowExceptionWhenUsernameExists() {

    RegistrationRequest request =
        new RegistrationRequest("john123", "john@example.com", "Password123", "John", "Smith");

    when(userRepository.existsByEmail("john@example.com")).thenReturn(false);
    when(userRepository.existsByUsername("john123")).thenReturn(true);

    assertThrows(DuplicateUsernameException.class, () -> userService.registerUser(request));

    verify(userRepository, never()).save(any(User.class));
    verify(passwordEncoder, never()).encode(anyString());
    verifyNoInteractions(userMapper);
  }

  // ==========================================
  // USER DELETION TESTS
  // ==========================================

  @Test
  void deleteUser_shouldDeleteUserWhenNoDependenciesExist() {

    User user = new User();
    user.setId(1L);

    when(userRepository.findById(1L)).thenReturn(Optional.of(user));
    when(postRepository.existsByAuthorId(1L)).thenReturn(false);
    when(commentRepository.existsByAuthorId(1L)).thenReturn(false);
    when(postLikeRepository.existsByUserId(1L)).thenReturn(false);

    userService.deleteUser(1L);

    verify(userRepository).delete(user);
    verify(postRepository).existsByAuthorId(1L);
    verify(commentRepository).existsByAuthorId(1L);
    verify(postLikeRepository).existsByUserId(1L);
  }

  @Test
  void deleteUser_shouldRejectDeletionWhenUserHasPosts() {

    User user = new User();
    user.setId(1L);

    when(userRepository.findById(1L)).thenReturn(Optional.of(user));
    when(postRepository.existsByAuthorId(1L)).thenReturn(true);
    when(commentRepository.existsByAuthorId(1L)).thenReturn(false);
    when(postLikeRepository.existsByUserId(1L)).thenReturn(false);

    assertThrows(IllegalStateException.class, () -> userService.deleteUser(1L));

    verify(postRepository).existsByAuthorId(1L);
    verify(commentRepository).existsByAuthorId(1L);
    verify(postLikeRepository).existsByUserId(1L);
    verify(userRepository, never()).delete(any(User.class));
  }

  @Test
  void deleteUser_shouldRejectDeletionWhenUserHasComments() {

    User user = new User();
    user.setId(1L);

    when(userRepository.findById(1L)).thenReturn(Optional.of(user));
    when(postRepository.existsByAuthorId(1L)).thenReturn(false);
    when(commentRepository.existsByAuthorId(1L)).thenReturn(true);
    when(postLikeRepository.existsByUserId(1L)).thenReturn(false);

    assertThrows(IllegalStateException.class, () -> userService.deleteUser(1L));

    verify(postRepository).existsByAuthorId(1L);
    verify(commentRepository).existsByAuthorId(1L);
    verify(postLikeRepository).existsByUserId(1L);
    verify(userRepository, never()).delete(any(User.class));
  }

  @Test
  void deleteUser_shouldRejectDeletionWhenUserHasLikes() {

    User user = new User();
    user.setId(1L);

    when(userRepository.findById(1L)).thenReturn(Optional.of(user));
    when(postRepository.existsByAuthorId(1L)).thenReturn(false);
    when(commentRepository.existsByAuthorId(1L)).thenReturn(false);
    when(postLikeRepository.existsByUserId(1L)).thenReturn(true);

    assertThrows(IllegalStateException.class, () -> userService.deleteUser(1L));

    verify(userRepository, never()).delete(any(User.class));
    verify(postRepository).existsByAuthorId(1L);
    verify(commentRepository).existsByAuthorId(1L);
    verify(postLikeRepository).existsByUserId(1L);
  }

  @Test
  void deleteUser_shouldRejectDeletionWhenUserHasMultipleDependencies() {

    User user = new User();
    user.setId(1L);

    when(userRepository.findById(1L)).thenReturn(Optional.of(user));
    when(postRepository.existsByAuthorId(1L)).thenReturn(true);
    when(commentRepository.existsByAuthorId(1L)).thenReturn(true);
    when(postLikeRepository.existsByUserId(1L)).thenReturn(true);

    assertThrows(IllegalStateException.class, () -> userService.deleteUser(1L));

    verify(postRepository).existsByAuthorId(1L);
    verify(commentRepository).existsByAuthorId(1L);
    verify(postLikeRepository).existsByUserId(1L);
    verify(userRepository, never()).delete(any(User.class));
  }

  @Test
  void deleteUser_shouldThrowExceptionWhenUserDoesNotExist() {

    when(userRepository.findById(99L)).thenReturn(Optional.empty());

    assertThrows(UserNotFoundException.class, () -> userService.deleteUser(99L));

    verify(userRepository, never()).delete(any(User.class));
    verifyNoInteractions(postRepository, commentRepository, postLikeRepository);
  }

  // ==========================================
  // USER STATUS TESTS
  // ==========================================

  @Test
  void updateUserStatus_shouldDisableUserSuccessfully() {

    User user = new User();
    user.setId(1L);
    user.setEnabled(true);

    when(userRepository.findById(1L)).thenReturn(Optional.of(user));

    userService.updateUserStatus(1L, false);

    assertFalse(user.isEnabled());
    verify(userRepository).findById(1L);
  }

  @Test
  void updateUserStatus_shouldEnableUserSuccessfully() {

    User user = new User();
    user.setId(1L);
    user.setEnabled(false);

    when(userRepository.findById(1L)).thenReturn(Optional.of(user));

    userService.updateUserStatus(1L, true);

    assertTrue(user.isEnabled());
    verify(userRepository).findById(1L);
  }

  @Test
  void updateUserStatus_shouldThrowExceptionWhenUserDoesNotExist() {

    when(userRepository.findById(99L)).thenReturn(Optional.empty());

    assertThrows(UserNotFoundException.class, () -> userService.updateUserStatus(99L, false));

    verify(userRepository).findById(99L);
  }

  // ==========================================
  // USER ROLE TESTS
  // ==========================================

  @Test
  void updateUserRole_shouldAssignAdminRoleSuccessfully() {

    User user = new User();
    user.setId(1L);
    user.setRole(Role.OPERATOR);

    when(userRepository.findById(1L)).thenReturn(Optional.of(user));

    userService.updateUserRole(1L, Role.ADMIN);

    assertEquals(Role.ADMIN, user.getRole());
    verify(userRepository).findById(1L);
  }

  @Test
  void updateUserRole_shouldAssignOperatorRoleSuccessfully() {

    User user = new User();
    user.setId(1L);
    user.setRole(Role.ADMIN);

    when(userRepository.findById(1L)).thenReturn(Optional.of(user));

    userService.updateUserRole(1L, Role.OPERATOR);

    assertEquals(Role.OPERATOR, user.getRole());
    verify(userRepository).findById(1L);
  }

  @Test
  void updateUserRole_shouldThrowExceptionWhenRoleIsNull() {

    assertThrows(IllegalArgumentException.class, () -> userService.updateUserRole(1L, null));

    verifyNoInteractions(userRepository);
  }

  @Test
  void updateUserRole_shouldRejectReaderRole() {

    assertThrows(IllegalArgumentException.class, () -> userService.updateUserRole(1L, Role.READER));

    verifyNoInteractions(userRepository);
  }

  @Test
  void updateUserRole_shouldThrowExceptionWhenUserDoesNotExist() {

    when(userRepository.findById(99L)).thenReturn(Optional.empty());

    assertThrows(UserNotFoundException.class, () -> userService.updateUserRole(99L, Role.ADMIN));

    verify(userRepository).findById(99L);
  }

  // ==========================================
  // GET USER PROFILE TESTS
  // ==========================================

  @Test
  void getUserProfile_shouldReturnExistingProfile() {

    User user = new User();
    user.setId(1L);

    Profile profile = new Profile();
    profile.setFirstName("John");
    profile.setLastName("Smith");

    user.setProfile(profile);

    ProfileResponse expectedResponse =
        new ProfileResponse("John", "Smith", null, false, null, null);

    when(userRepository.findById(1L)).thenReturn(Optional.of(user));
    when(userMapper.toProfileResponse(profile)).thenReturn(expectedResponse);

    ProfileResponse actualResponse = userService.getUserProfile(1L);

    assertNotNull(actualResponse);
    assertEquals("John", actualResponse.getFirstName());
    assertEquals("Smith", actualResponse.getLastName());

    verify(userRepository).findById(1L);
    verify(userMapper).toProfileResponse(profile);
  }

  @Test
  void getUserProfile_shouldThrowExceptionWhenUserDoesNotExist() {

    when(userRepository.findById(99L)).thenReturn(Optional.empty());

    assertThrows(UserNotFoundException.class, () -> userService.getUserProfile(99L));

    verify(userRepository).findById(99L);
    verifyNoInteractions(userMapper);
  }

  // ==========================================
  // UPDATE USER PROFILE TESTS
  // ==========================================

  @Test
  void updateUserProfile_shouldUpdateExistingProfile() {

    User user = new User();
    user.setId(1L);

    Profile profile = new Profile();
    profile.setFirstName("Old");
    profile.setLastName("Name");

    user.setProfile(profile);

    ProfileUpdateRequest request =
        new ProfileUpdateRequest(" John ", " Smith ", "Updated profile", LocalDate.of(2000, 5, 15));

    ProfileResponse expectedResponse =
        new ProfileResponse(
            "John", "Smith", "Updated profile", false, null, LocalDate.of(2000, 5, 15));

    when(userRepository.findById(1L)).thenReturn(Optional.of(user));
    when(userMapper.toProfileResponse(profile)).thenReturn(expectedResponse);

    ProfileResponse actualResponse = userService.updateUserProfile(1L, request);

    assertNotNull(actualResponse);

    assertEquals("John", profile.getFirstName());
    assertEquals("Smith", profile.getLastName());
    assertEquals("Updated profile", profile.getBio());
    assertEquals(LocalDate.of(2000, 5, 15), profile.getDateOfBirth());

    assertSame(profile, user.getProfile());
    assertSame(user, profile.getUser());

    assertEquals("John", actualResponse.getFirstName());
    assertEquals("Smith", actualResponse.getLastName());

    verify(userRepository).findById(1L);
    verify(userMapper).toProfileResponse(profile);
  }

  @Test
  void updateUserProfile_shouldCreateProfileWhenNoneExists() {

    User user = new User();
    user.setId(1L);

    ProfileUpdateRequest request = new ProfileUpdateRequest("Jane", "Doe", "New profile", null);

    when(userRepository.findById(1L)).thenReturn(Optional.of(user));

    when(userMapper.toProfileResponse(any(Profile.class)))
        .thenAnswer(
            invocation -> {
              Profile profile = invocation.getArgument(0);

              return new ProfileResponse(
                  profile.getFirstName(),
                  profile.getLastName(),
                  profile.getBio(),
                  profile.getProfilePicture() != null,
                  null,
                  profile.getDateOfBirth());
            });

    ProfileResponse actualResponse = userService.updateUserProfile(1L, request);

    assertNotNull(actualResponse);
    assertNotNull(user.getProfile());

    assertEquals("Jane", user.getProfile().getFirstName());
    assertEquals("Doe", user.getProfile().getLastName());
    assertEquals("New profile", user.getProfile().getBio());

    assertSame(user, user.getProfile().getUser());

    assertEquals("Jane", actualResponse.getFirstName());
    assertEquals("Doe", actualResponse.getLastName());

    verify(userMapper).toProfileResponse(user.getProfile());
  }

  @Test
  void updateUserProfile_shouldThrowExceptionWhenUserDoesNotExist() {

    ProfileUpdateRequest request = new ProfileUpdateRequest("Jane", "Doe", "New profile", null);

    when(userRepository.findById(99L)).thenReturn(Optional.empty());

    assertThrows(UserNotFoundException.class, () -> userService.updateUserProfile(99L, request));

    verify(userRepository).findById(99L);
    verifyNoInteractions(userMapper);
  }

  // ==========================================
  // GET MY PROFILE TESTS
  // ==========================================

  @Test
  void getMyProfile_shouldNormalizeEmail() {

    User user = new User();
    user.setEmail("john@example.com");

    Profile profile = new Profile();
    profile.setFirstName("John");
    profile.setLastName("Smith");

    user.setProfile(profile);

    ProfileResponse expectedResponse =
        new ProfileResponse("John", "Smith", null, false, null, null);

    when(userRepository.findByEmail("john@example.com")).thenReturn(Optional.of(user));
    when(userMapper.toProfileResponse(profile)).thenReturn(expectedResponse);

    ProfileResponse actualResponse = userService.getMyProfile(" JOHN@EXAMPLE.COM ");

    assertNotNull(actualResponse);
    assertEquals("John", actualResponse.getFirstName());
    assertEquals("Smith", actualResponse.getLastName());

    verify(userRepository).findByEmail("john@example.com");
    verify(userMapper).toProfileResponse(profile);
  }

  @Test
  void getMyProfile_shouldThrowExceptionWhenUserDoesNotExist() {

    when(userRepository.findByEmail("unknown@example.com")).thenReturn(Optional.empty());

    assertThrows(
        UserNotFoundException.class, () -> userService.getMyProfile("unknown@example.com"));

    verify(userRepository).findByEmail("unknown@example.com");
    verifyNoInteractions(userMapper);
  }

  // ==========================================
  // UPDATE MY PROFILE TESTS
  // ==========================================

  @Test
  void updateMyProfile_shouldNormalizeEmailAndUpdateProfile() {

    User user = new User();
    user.setEmail("john@example.com");

    Profile profile = new Profile();
    profile.setFirstName("Old");
    profile.setLastName("Name");

    user.setProfile(profile);

    ProfileUpdateRequest request =
        new ProfileUpdateRequest("John", "Smith", "My updated bio", null);

    when(userRepository.findByEmail("john@example.com")).thenReturn(Optional.of(user));

    when(userMapper.toProfileResponse(profile))
        .thenAnswer(
            invocation ->
                new ProfileResponse(
                    profile.getFirstName(),
                    profile.getLastName(),
                    profile.getBio(),
                    profile.getProfilePicture() != null,
                    null,
                    profile.getDateOfBirth()));

    ProfileResponse actualResponse = userService.updateMyProfile(" JOHN@EXAMPLE.COM ", request);

    assertNotNull(actualResponse);

    assertEquals("John", profile.getFirstName());
    assertEquals("Smith", profile.getLastName());
    assertEquals("My updated bio", profile.getBio());

    assertEquals("John", actualResponse.getFirstName());

    verify(userRepository).findByEmail("john@example.com");
    verify(userMapper).toProfileResponse(profile);
  }

  @Test
  void updateMyProfile_shouldCreateProfileWhenNoneExists() {

    User user = new User();
    user.setEmail("jane@example.com");

    ProfileUpdateRequest request = new ProfileUpdateRequest("Jane", "Doe", "New bio", null);

    when(userRepository.findByEmail("jane@example.com")).thenReturn(Optional.of(user));

    when(userMapper.toProfileResponse(any(Profile.class)))
        .thenAnswer(
            invocation -> {
              Profile profile = invocation.getArgument(0);

              return new ProfileResponse(
                  profile.getFirstName(),
                  profile.getLastName(),
                  profile.getBio(),
                  profile.getProfilePicture() != null,
                  null,
                  profile.getDateOfBirth());
            });

    ProfileResponse actualResponse = userService.updateMyProfile("jane@example.com", request);

    assertNotNull(actualResponse);
    assertNotNull(user.getProfile());

    assertEquals("Jane", user.getProfile().getFirstName());
    assertEquals("Doe", user.getProfile().getLastName());

    assertSame(user, user.getProfile().getUser());

    assertEquals("Jane", actualResponse.getFirstName());

    verify(userMapper).toProfileResponse(user.getProfile());
  }

  @Test
  void updateMyProfile_shouldThrowExceptionWhenUserDoesNotExist() {

    ProfileUpdateRequest request = new ProfileUpdateRequest("Jane", "Doe", "New bio", null);

    when(userRepository.findByEmail("unknown@example.com")).thenReturn(Optional.empty());

    assertThrows(
        UserNotFoundException.class,
        () -> userService.updateMyProfile("unknown@example.com", request));

    verify(userRepository).findByEmail("unknown@example.com");
    verifyNoInteractions(userMapper);
  }

  // ==========================================
  // OTHER USER TESTS
  // ==========================================

  @Test
  void getAllUsers_shouldReturnAllUsers() {

    User user = new User();
    user.setId(1L);
    user.setUsername("john123");

    UserResponse expectedResponse = mock(UserResponse.class);

    when(userRepository.findAll()).thenReturn(List.of(user));
    when(userMapper.toUserResponse(user)).thenReturn(expectedResponse);

    List<UserResponse> actualResponse = userService.getAllUsers();

    assertEquals(1, actualResponse.size());
    assertSame(expectedResponse, actualResponse.get(0));

    verify(userRepository).findAll();
    verify(userMapper).toUserResponse(user);
  }

  @Test
  void getUserById_shouldReturnUserSuccessfully() {

    User user = new User();
    user.setId(1L);

    UserResponse expectedResponse = mock(UserResponse.class);

    when(userRepository.findById(1L)).thenReturn(Optional.of(user));
    when(userMapper.toUserResponse(user)).thenReturn(expectedResponse);

    UserResponse actualResponse = userService.getUserById(1L);

    assertSame(expectedResponse, actualResponse);

    verify(userRepository).findById(1L);
    verify(userMapper).toUserResponse(user);
  }

  @Test
  void getUserById_shouldThrowExceptionWhenUserDoesNotExist() {

    when(userRepository.findById(99L)).thenReturn(Optional.empty());

    assertThrows(UserNotFoundException.class, () -> userService.getUserById(99L));

    verifyNoInteractions(userMapper);
  }

  @Test
  void getCurrentUser_shouldReturnCurrentUserSuccessfully() {

    User user = new User();
    user.setEmail("john@example.com");

    CurrentUserResponse expectedResponse = mock(CurrentUserResponse.class);

    when(userRepository.findByEmail("john@example.com")).thenReturn(Optional.of(user));
    when(userMapper.toCurrentUserResponse(user)).thenReturn(expectedResponse);

    CurrentUserResponse actualResponse = userService.getCurrentUser(" JOHN@EXAMPLE.COM ");

    assertSame(expectedResponse, actualResponse);

    verify(userRepository).findByEmail("john@example.com");
    verify(userMapper).toCurrentUserResponse(user);
  }

  @Test
  void getCurrentUser_shouldThrowExceptionWhenUserDoesNotExist() {

    when(userRepository.findByEmail("unknown@example.com")).thenReturn(Optional.empty());

    assertThrows(
        UserNotFoundException.class, () -> userService.getCurrentUser("unknown@example.com"));

    verifyNoInteractions(userMapper);
  }

  // ==========================================
  // RANDOM USER TESTS
  // ==========================================

  @Test
  void getRandomUsers_shouldReturnEmptyListWhenLimitIsZero() {

    List<UserSuggestionResponse> result = userService.getRandomUsers("john@example.com", 0);

    assertTrue(result.isEmpty());

    verifyNoInteractions(userRepository);
    verifyNoInteractions(userMapper);
  }

  @Test
  void getRandomUsers_shouldReturnEmptyListWhenLimitIsNegative() {

    List<UserSuggestionResponse> result = userService.getRandomUsers("john@example.com", -5);

    assertTrue(result.isEmpty());

    verifyNoInteractions(userRepository);
    verifyNoInteractions(userMapper);
  }

  @Test
  void getRandomUsers_shouldLimitMaximumResultsToTwenty() {

    when(userRepository.findRandomUsers("john@example.com", 20)).thenReturn(List.of());

    List<UserSuggestionResponse> result = userService.getRandomUsers(" JOHN@EXAMPLE.COM ", 50);

    assertNotNull(result);
    assertTrue(result.isEmpty());

    verify(userRepository).findRandomUsers("john@example.com", 20);
  }

  @Test
  void getRandomUsers_shouldReturnSuggestionsSuccessfully() {

    User user = new User();
    user.setId(2L);
    user.setUsername("jane123");

    UserSuggestionResponse expectedResponse = mock(UserSuggestionResponse.class);

    when(userRepository.findRandomUsers("john@example.com", 5)).thenReturn(List.of(user));
    when(userMapper.toUserSuggestionResponse(user)).thenReturn(expectedResponse);

    List<UserSuggestionResponse> result = userService.getRandomUsers("john@example.com", 5);

    assertEquals(1, result.size());
    assertSame(expectedResponse, result.get(0));

    verify(userRepository).findRandomUsers("john@example.com", 5);
    verify(userMapper).toUserSuggestionResponse(user);
  }

  // ==========================================
  // PUBLIC PROFILE TESTS
  // ==========================================

  @Test
  void getPublicUserProfile_shouldReturnPublicProfileSuccessfully() {

    User user = new User();
    user.setId(1L);
    user.setUsername("john123");

    Profile profile = new Profile();
    profile.setFirstName("John");
    profile.setLastName("Smith");

    user.setProfile(profile);

    ProfileResponse profileResponse = new ProfileResponse("John", "Smith", null, false, null, null);

    when(userRepository.findById(1L)).thenReturn(Optional.of(user));
    when(userMapper.toProfileResponse(profile)).thenReturn(profileResponse);

    PublicProfileResponse result = userService.getPublicUserProfile(1L);

    assertNotNull(result);
    assertEquals("john123", result.getUsername());
    assertEquals("John", result.getProfile().getFirstName());

    verify(userRepository).findById(1L);
    verify(userMapper).toProfileResponse(profile);
  }

  @Test
  void getPublicUserProfile_shouldThrowExceptionWhenProfileDoesNotExist() {

    User user = new User();
    user.setId(1L);
    user.setUsername("john123");

    when(userRepository.findById(1L)).thenReturn(Optional.of(user));

    assertThrows(UserNotFoundException.class, () -> userService.getPublicUserProfile(1L));

    verifyNoInteractions(userMapper);
  }

  // ==========================================
  // PROFILE PICTURE TESTS
  // ==========================================

  @Test
  void uploadProfilePicture_shouldUploadSuccessfully() throws Exception {

    byte[] imageBytes = "test-image".getBytes();

    MultipartFile file = new MockMultipartFile("file", "profile.jpg", "image/jpeg", imageBytes);

    User user = new User();
    user.setEmail("john@example.com");

    when(imageValidationService.validate(imageBytes)).thenReturn("image/jpeg");
    when(userRepository.findByEmail("john@example.com")).thenReturn(Optional.of(user));

    userService.uploadProfilePicture("john@example.com", file);

    assertNotNull(user.getProfile());
    assertNotNull(user.getProfile().getProfilePicture());

    Image image = user.getProfile().getProfilePicture();

    assertArrayEquals(imageBytes, image.getImageData());
    assertEquals("image/jpeg", image.getContentType());
    assertEquals(imageBytes.length, image.getFileSize());

    verify(imageValidationService).validate(imageBytes);
    verify(userRepository).findByEmail("john@example.com");
  }

  @Test
  void uploadProfilePicture_shouldRejectNullFile() {

    assertThrows(
        IllegalArgumentException.class,
        () -> userService.uploadProfilePicture("john@example.com", null));

    verifyNoInteractions(imageValidationService, userRepository);
  }

  @Test
  void uploadProfilePicture_shouldRejectEmptyFile() {

    MultipartFile file = new MockMultipartFile("file", "profile.jpg", "image/jpeg", new byte[0]);

    assertThrows(
        IllegalArgumentException.class,
        () -> userService.uploadProfilePicture("john@example.com", file));

    verifyNoInteractions(imageValidationService, userRepository);
  }

  @Test
  void uploadProfilePicture_shouldThrowWhenFileCannotBeRead() throws Exception {

    MultipartFile file = mock(MultipartFile.class);

    when(file.isEmpty()).thenReturn(false);
    when(file.getBytes()).thenThrow(new IOException("Read error"));

    assertThrows(
        IllegalStateException.class,
        () -> userService.uploadProfilePicture("john@example.com", file));

    verifyNoInteractions(imageValidationService, userRepository);
  }

  @Test
  void uploadProfilePicture_shouldCreateProfileWhenMissing() throws Exception {

    byte[] imageBytes = "test-image".getBytes();

    MultipartFile file = new MockMultipartFile("file", "profile.jpg", "image/jpeg", imageBytes);

    User user = new User();
    user.setEmail("john@example.com");

    when(imageValidationService.validate(imageBytes)).thenReturn("image/jpeg");
    when(userRepository.findByEmail("john@example.com")).thenReturn(Optional.of(user));

    userService.uploadProfilePicture("john@example.com", file);

    assertNotNull(user.getProfile());
    assertSame(user, user.getProfile().getUser());
    assertNotNull(user.getProfile().getProfilePicture());
  }

  @Test
  void uploadProfilePicture_shouldThrowWhenUserDoesNotExist() throws Exception {

    byte[] imageBytes = "test-image".getBytes();

    MultipartFile file = new MockMultipartFile("file", "profile.jpg", "image/jpeg", imageBytes);

    when(imageValidationService.validate(imageBytes)).thenReturn("image/jpeg");
    when(userRepository.findByEmail("john@example.com")).thenReturn(Optional.empty());

    assertThrows(
        UserNotFoundException.class,
        () -> userService.uploadProfilePicture("john@example.com", file));

    verify(userRepository).findByEmail("john@example.com");
  }

  @Test
  void getProfilePicture_shouldReturnProfilePicture() {

    User user = new User();
    user.setId(1L);

    Profile profile = new Profile();

    Image image = new Image();
    image.setImageData(new byte[] {1, 2, 3});
    image.setContentType("image/jpeg");
    image.setFileSize(3);

    profile.setProfilePicture(image);
    user.setProfile(profile);

    when(userRepository.findById(1L)).thenReturn(Optional.of(user));

    ProfilePictureResponse response = userService.getProfilePicture(1L);

    assertNotNull(response);

    verify(userRepository).findById(1L);
  }

  @Test
  void getProfilePicture_shouldThrowWhenProfileDoesNotExist() {

    User user = new User();
    user.setId(1L);

    when(userRepository.findById(1L)).thenReturn(Optional.of(user));

    assertThrows(UserNotFoundException.class, () -> userService.getProfilePicture(1L));
  }

  @Test
  void getProfilePicture_shouldThrowWhenPictureDoesNotExist() {

    User user = new User();
    user.setId(1L);
    user.setProfile(new Profile());

    when(userRepository.findById(1L)).thenReturn(Optional.of(user));

    assertThrows(UserNotFoundException.class, () -> userService.getProfilePicture(1L));
  }

  @Test
  void getProfilePicture_shouldThrowWhenUserDoesNotExist() {

    when(userRepository.findById(99L)).thenReturn(Optional.empty());

    assertThrows(UserNotFoundException.class, () -> userService.getProfilePicture(99L));
  }

  @Test
  void deleteProfilePicture_shouldDeleteExistingPicture() {

    User user = new User();
    user.setEmail("john@example.com");

    Profile profile = new Profile();

    Image image = new Image();
    image.setImageData(new byte[] {1, 2, 3});
    image.setContentType("image/jpeg");

    profile.setProfilePicture(image);
    user.setProfile(profile);

    when(userRepository.findByEmail("john@example.com")).thenReturn(Optional.of(user));

    userService.deleteProfilePicture("john@example.com");

    assertNull(profile.getProfilePicture());

    verify(userRepository).findByEmail("john@example.com");
  }

  @Test
  void deleteProfilePicture_shouldThrowWhenProfileDoesNotExist() {

    User user = new User();
    user.setEmail("john@example.com");

    when(userRepository.findByEmail("john@example.com")).thenReturn(Optional.of(user));

    assertThrows(
        UserNotFoundException.class, () -> userService.deleteProfilePicture("john@example.com"));
  }

  @Test
  void deleteProfilePicture_shouldThrowWhenPictureDoesNotExist() {

    User user = new User();
    user.setEmail("john@example.com");
    user.setProfile(new Profile());

    when(userRepository.findByEmail("john@example.com")).thenReturn(Optional.of(user));

    assertThrows(
        UserNotFoundException.class, () -> userService.deleteProfilePicture("john@example.com"));
  }

  @Test
  void deleteProfilePicture_shouldThrowWhenUserDoesNotExist() {

    when(userRepository.findByEmail("john@example.com")).thenReturn(Optional.empty());

    assertThrows(
        UserNotFoundException.class, () -> userService.deleteProfilePicture("john@example.com"));
  }
}
