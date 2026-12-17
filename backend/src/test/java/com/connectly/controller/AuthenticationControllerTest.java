package com.connectly.controller;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.connectly.config.RefreshCookieConfig;
import com.connectly.entity.User;
import com.connectly.enums.Role;
import com.connectly.repository.UserRepository;
import com.connectly.util.TestJsonLoader;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@ActiveProfiles("test")
class AuthenticationControllerTest {

  @Autowired private MockMvc mockMvc;

  @Autowired private UserRepository userRepository;

  @Autowired private PasswordEncoder passwordEncoder;

  @Autowired private RefreshCookieConfig cookieConfig;

  private void createTestUser() {

    User user = new User();
    user.setUsername("loginuser");
    user.setEmail("login@example.com");
    user.setPassword(passwordEncoder.encode("Password123"));
    user.setRole(Role.OPERATOR);
    user.setEnabled(true);

    userRepository.save(user);
  }

  private Cookie loginAndGetRefreshCookie() throws Exception {

    createTestUser();

    String request = TestJsonLoader.load("testdata/auth/login-valid.json");

    var result =
        mockMvc
            .perform(
                post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(request))
            .andExpect(status().isOk())
            .andReturn();

    Cookie refreshCookie = result.getResponse().getCookie(cookieConfig.getCookieName());

    assertNotNull(refreshCookie, "Refresh cookie should be present after successful login");

    return refreshCookie;
  }

  @Test
  void login_shouldReturnTokenWhenCredentialsAreValid() throws Exception {

    createTestUser();

    String request = TestJsonLoader.load("testdata/auth/login-valid.json");

    mockMvc
        .perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(request))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.accessToken").isNotEmpty())
        .andExpect(jsonPath("$.tokenType").value("Bearer"))
        .andExpect(jsonPath("$.expiresIn").value(900));
  }

  @Test
  void login_shouldReturnUnauthorizedWhenPasswordIsIncorrect() throws Exception {

    createTestUser();

    String request = TestJsonLoader.load("testdata/auth/login-invalid-password.json");

    mockMvc
        .perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(request))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.status").value(401))
        .andExpect(jsonPath("$.code").value("UNAUTHORIZED"))
        .andExpect(jsonPath("$.message").value("Invalid email or password"));
  }

  @Test
  void login_shouldReturnUnauthorizedWhenEmailDoesNotExist() throws Exception {

    String request = TestJsonLoader.load("testdata/auth/login-unknown-email.json");

    mockMvc
        .perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(request))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.status").value(401));
  }

  @Test
  void login_shouldReturnBadRequestWhenRequestIsInvalid() throws Exception {

    String request = TestJsonLoader.load("testdata/auth/login-invalid-request.json");

    mockMvc
        .perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(request))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.status").value(400))
        .andExpect(jsonPath("$.validationErrors").exists());
  }

  @Test
  void login_shouldReturnUnauthorizedWhenAccountIsDisabled() throws Exception {

    User user = new User();
    user.setUsername("disableduser");
    user.setEmail("disabled@example.com");
    user.setPassword(passwordEncoder.encode("Password123"));
    user.setRole(Role.OPERATOR);
    user.setEnabled(false);

    userRepository.save(user);

    String request = TestJsonLoader.load("testdata/auth/login-disabled-account.json");

    mockMvc
        .perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(request))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.status").value(401))
        .andExpect(jsonPath("$.code").value("UNAUTHORIZED"))
        .andExpect(jsonPath("$.message").value("Invalid email or password"));
  }

  @Test
  void refresh_shouldReturnNewAccessTokenWhenRefreshTokenIsValid() throws Exception {

    Cookie refreshCookie = loginAndGetRefreshCookie();

    mockMvc
        .perform(post("/api/auth/refresh").cookie(refreshCookie))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.accessToken").isNotEmpty())
        .andExpect(jsonPath("$.tokenType").value("Bearer"))
        .andExpect(jsonPath("$.expiresIn").value(900))
        .andExpect(header().exists("Set-Cookie"));
  }

  @Test
  void refresh_shouldReturnUnauthorizedWhenCookieIsMissing() throws Exception {

    mockMvc.perform(post("/api/auth/refresh")).andExpect(status().isUnauthorized());
  }

  @Test
  void refresh_shouldReturnUnauthorizedWhenRefreshCookieIsMissing() throws Exception {

    mockMvc
        .perform(post("/api/auth/refresh").cookie(new Cookie("OTHER_COOKIE", "value")))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void refresh_shouldReturnUnauthorizedWhenTokenIsInvalid() throws Exception {

    mockMvc
        .perform(post("/api/auth/refresh").cookie(new Cookie("refreshToken", "invalid-token")))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void logout_shouldReturnNoContentWhenRefreshTokenIsValid() throws Exception {

    Cookie refreshCookie = loginAndGetRefreshCookie();

    mockMvc
        .perform(post("/api/auth/logout").cookie(refreshCookie))
        .andExpect(status().isNoContent())
        .andExpect(header().exists("Set-Cookie"));
  }

  @Test
  void logout_shouldReturnUnauthorizedWhenCookieIsMissing() throws Exception {

    mockMvc.perform(post("/api/auth/logout")).andExpect(status().isUnauthorized());
  }

  @Test
  void logout_shouldReturnUnauthorizedWhenRefreshCookieIsMissing() throws Exception {

    mockMvc
        .perform(post("/api/auth/logout").cookie(new Cookie("OTHER_COOKIE", "value")))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void logout_shouldReturnUnauthorizedWhenTokenIsInvalid() throws Exception {

    mockMvc
        .perform(post("/api/auth/logout").cookie(new Cookie("refreshToken", "invalid-token")))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void csrf_shouldReturnTokenWhenCookieExists() throws Exception {

    mockMvc
        .perform(get("/api/auth/csrf").cookie(new Cookie("XSRF-TOKEN", "test-csrf-token")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.token").value("test-csrf-token"));
  }

  @Test
  void csrf_shouldReturnNoContentWhenCookieIsMissing() throws Exception {

    mockMvc.perform(get("/api/auth/csrf")).andExpect(status().isNoContent());
  }

  @Test
  void csrf_shouldReturnNoContentWhenCookieHasDifferentName() throws Exception {

    mockMvc
        .perform(get("/api/auth/csrf").cookie(new Cookie("OTHER_COOKIE", "value")))
        .andExpect(status().isNoContent());
  }
}
