package com.connectly.config;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.connectly.entity.User;
import com.connectly.enums.Role;
import com.connectly.repository.UserRepository;
import com.connectly.security.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@SpringBootTest
@AutoConfigureMockMvc
@Import(SecurityIntegrationTest.ProtectedEndpointTestConfiguration.class)
@ActiveProfiles("test")
class SecurityIntegrationTest {

  @Autowired private MockMvc mockMvc;

  @Autowired private JwtService jwtService;

  @Autowired private UserRepository userRepository;

  @Test
  void protectedEndpoint_shouldReturnUnauthorizedWithoutToken() throws Exception {

    mockMvc.perform(get("/api/test/protected")).andExpect(status().isUnauthorized());
  }

  @Test
  void protectedEndpoint_shouldReturnUnauthorizedWithInvalidToken() throws Exception {

    mockMvc
        .perform(get("/api/test/protected").header("Authorization", "Bearer invalid.jwt.token"))
        .andExpect(status().isUnauthorized());
  }

  @Test
  @Transactional
  void protectedEndpoint_shouldAllowAccessWithValidToken() throws Exception {

    User user = new User();

    user.setUsername("john");
    user.setEmail("john@example.com");
    user.setPassword("encodedPassword");
    user.setRole(Role.OPERATOR);
    user.setEnabled(true);

    user = userRepository.saveAndFlush(user);

    String token = jwtService.generateToken(user);

    mockMvc
        .perform(
            get("/api/test/protected")
                .header("Authorization", "Bearer " + token)
                .accept(MediaType.TEXT_PLAIN))
        .andExpect(status().isOk())
        .andExpect(content().string("JWT authentication successful"));
  }

  @TestConfiguration
  static class ProtectedEndpointTestConfiguration {

    @Bean
    ProtectedEndpointController protectedEndpointController() {
      return new ProtectedEndpointController();
    }
  }

  @RestController
  static class ProtectedEndpointController {

    @GetMapping("/api/test/protected")
    public String protectedEndpoint() {
      return "JWT authentication successful";
    }
  }
}
