package com.connectly.controller;

import com.connectly.entity.Profile;
import com.connectly.entity.User;
import com.connectly.enums.Role;
import com.connectly.repository.UserRepository;
import com.connectly.security.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.UUID;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class UserControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JwtService jwtService;

    private String readJson(String filename) throws Exception {
        ClassPathResource resource = new ClassPathResource(
                "testdata/users/" + filename
        );

        return resource.getContentAsString(StandardCharsets.UTF_8);
    }

    // --------------------------------------------------
    // Registration tests
    // --------------------------------------------------

    @Test
    void registerUser_shouldReturnCreated() throws Exception {

        String request = readJson("register-user.json");

        mockMvc.perform(post("/api/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.username")
                        .value("controlleruser"))
                .andExpect(jsonPath("$.email")
                        .value("controller@example.com"))
                .andExpect(jsonPath("$.role")
                        .value("OPERATOR"))
                .andExpect(jsonPath("$.message")
                        .value("Registration successful"));
    }

    @Test
    void registerUser_shouldReturnBadRequestWhenInputIsInvalid()
            throws Exception {

        String request = readJson("register-user-invalid.json");

        mockMvc.perform(post("/api/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.validationErrors").exists());
    }

    @Test
    void registerUser_shouldReturnConflictWhenEmailExists()
            throws Exception {

        String request = readJson("register-user.json");

        mockMvc.perform(post("/api/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isCreated());

        String secondRequest = request.replace(
                "controlleruser",
                "anotheruser"
        );

        mockMvc.perform(post("/api/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(secondRequest))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void registerUser_shouldReturnConflictWhenUsernameExists()
            throws Exception {

        String request = readJson("register-user.json");

        mockMvc.perform(post("/api/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isCreated());

        String secondRequest = request.replace(
                "controller@example.com",
                "another@example.com"
        );

        mockMvc.perform(post("/api/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(secondRequest))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void registerUser_shouldReturnBadRequestWhenJsonIsMalformed()
            throws Exception {

        mockMvc.perform(post("/api/users/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{ invalid json }"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.code")
                        .value("MALFORMED_REQUEST"))
                .andExpect(jsonPath("$.message")
                        .value("Request body is missing or contains invalid JSON"))
                .andExpect(jsonPath("$.validationErrors").isEmpty());
    }

    @Test
    void registerUser_shouldReturnBadRequestWhenRequestBodyIsMissing()
            throws Exception {

        mockMvc.perform(post("/api/users/register")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isBadRequest());
    }

    // --------------------------------------------------
    // Public profile tests
    // --------------------------------------------------

    @Test
    void getUserProfile_shouldReturnProfile() throws Exception {

        User user = createTestUser(
                "profileuser",
                "profile@example.com",
                true
        );

        mockMvc.perform(get(
                        "/api/users/{userId}/profile",
                        user.getId()
                ))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("John"))
                .andExpect(jsonPath("$.lastName").value("Smith"))
                .andExpect(jsonPath("$.bio").value("Test biography"));
    }

    @Test
    void getUserProfile_shouldReturnNotFoundWhenUserDoesNotExist()
            throws Exception {

        mockMvc.perform(get("/api/users/999999/profile"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code")
                        .value("USER_NOT_FOUND"));
    }

    @Test
    void getPublicUserProfile_shouldReturnPublicProfile()
            throws Exception {

        User user = createTestUser(
                "publicuser",
                "public@example.com",
                true
        );

        mockMvc.perform(get(
                        "/api/users/{userId}/public-profile",
                        user.getId()
                ))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(user.getId()))
                .andExpect(jsonPath("$.username").value("publicuser"))
                .andExpect(jsonPath("$.profile.firstName").value("John"))
                .andExpect(jsonPath("$.profile.lastName").value("Smith"))
                .andExpect(jsonPath("$.profile.bio").value("Test biography"));
    }

    @Test
    void getPublicUserProfile_shouldReturnNotFoundWhenUserDoesNotExist()
            throws Exception {

        mockMvc.perform(get("/api/users/999999/public-profile"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code")
                        .value("USER_NOT_FOUND"));
    }

    @Test
    void getPublicUserProfile_shouldReturnNotFoundWhenProfileDoesNotExist()
            throws Exception {

        User user = createTestUser(
                "noprofile",
                "noprofile@example.com",
                false
        );

        mockMvc.perform(get(
                        "/api/users/{userId}/public-profile",
                        user.getId()
                ))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code")
                        .value("USER_NOT_FOUND"));
    }

    // --------------------------------------------------
    // Authenticated profile tests
    // --------------------------------------------------

    @Test
    void getMyProfile_shouldReturnProfileWhenAuthenticated()
            throws Exception {

        User user = createTestUser(
                "authenticateduser",
                "authenticated@example.com",
                true
        );

        String token = jwtService.generateToken(user);

        mockMvc.perform(get("/api/users/me/profile")
                        .header(
                                "Authorization",
                                "Bearer " + token
                        ))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("John"))
                .andExpect(jsonPath("$.lastName").value("Smith"))
                .andExpect(jsonPath("$.bio").value("Test biography"));
    }

    @Test
    void getMyProfile_shouldReturnUnauthorizedWithoutToken()
            throws Exception {

        mockMvc.perform(get("/api/users/me/profile"))
                .andExpect(status().isUnauthorized());
    }

    // --------------------------------------------------
    // Current user tests
    // --------------------------------------------------

    @Test
    void getCurrentUser_shouldReturnCurrentUserWhenAuthenticated()
            throws Exception {

        User user = createTestUser(
                "currentuser",
                "current@example.com",
                true
        );

        String token = jwtService.generateToken(user);

        mockMvc.perform(get("/api/users/me")
                        .header(
                                "Authorization",
                                "Bearer " + token
                        ))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(user.getId()))
                .andExpect(jsonPath("$.username").value("currentuser"))
                .andExpect(jsonPath("$.email").value("current@example.com"))
                .andExpect(jsonPath("$.role").value("OPERATOR"))
                .andExpect(jsonPath("$.firstName").value("John"))
                .andExpect(jsonPath("$.lastName").value("Smith"))
                .andExpect(jsonPath("$.bio").value("Test biography"));
    }

    @Test
    void getCurrentUser_shouldReturnUnauthorizedWithoutToken()
            throws Exception {

        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void getCurrentUser_shouldReturnNotFoundWhenUserDoesNotExist()
            throws Exception {

        User unknownUser = new User();
        unknownUser.setEmail("unknown@example.com");
        unknownUser.setRole(Role.OPERATOR);
        unknownUser.setEnabled(true);

        String token = jwtService.generateToken(unknownUser);

        mockMvc.perform(get("/api/users/me")
                        .header(
                                "Authorization",
                                "Bearer " + token
                        ))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("USER_NOT_FOUND"));
    }

    // --------------------------------------------------
    // User suggestions tests
    // --------------------------------------------------

    @Test
    void getRandomUsers_shouldReturnSuggestionsWhenAuthenticated()
            throws Exception {

        // Isolate this test from pre-existing database records.
        disableExistingUsers();

        String suffix = UUID.randomUUID()
                .toString()
                .replace("-", "")
                .substring(0, 8);

        User currentUser = createTestUser(
                "current" + suffix,
                "current" + suffix + "@example.com",
                true
        );

        String firstUsername = "first" + suffix;
        String secondUsername = "second" + suffix;

        createTestUser(
                firstUsername,
                firstUsername + "@example.com",
                true
        );

        createTestUser(
                secondUsername,
                secondUsername + "@example.com",
                true
        );

        userRepository.flush();

        String token = jwtService.generateToken(currentUser);

        mockMvc.perform(get("/api/users/suggestions")
                        .header(
                                "Authorization",
                                "Bearer " + token
                        ))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[*].username")
                        .value(containsInAnyOrder(
                                firstUsername,
                                secondUsername
                        )));
    }

    @Test
    void getRandomUsers_shouldReturnEmptyListWhenNoOtherUsersExist()
            throws Exception {

        // Make all previously existing accounts ineligible.
        disableExistingUsers();

        String suffix = UUID.randomUUID()
                .toString()
                .replace("-", "")
                .substring(0, 8);

        User currentUser = createTestUser(
                "onlyuser" + suffix,
                "onlyuser" + suffix + "@example.com",
                true
        );

        userRepository.flush();

        String token = jwtService.generateToken(currentUser);

        mockMvc.perform(get("/api/users/suggestions")
                        .header(
                                "Authorization",
                                "Bearer " + token
                        ))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void getRandomUsers_shouldReturnUnauthorizedWithoutToken()
            throws Exception {

        mockMvc.perform(get("/api/users/suggestions"))
                .andExpect(status().isUnauthorized());
    }

    // --------------------------------------------------
    // Test data helper
    // --------------------------------------------------

    private void disableExistingUsers() {

        userRepository.findAll().forEach(user ->
                user.setEnabled(false)
        );

        userRepository.flush();
    }

    private User createTestUser(
            String username,
            String email,
            boolean withProfile
    ) {

        User user = new User();

        user.setUsername(username);
        user.setEmail(email);
        user.setPassword("encoded-test-password");
        user.setRole(Role.OPERATOR);
        user.setEnabled(true);

        if (withProfile) {

            Profile profile = new Profile();

            profile.setFirstName("John");
            profile.setLastName("Smith");
            profile.setBio("Test biography");

            user.setProfile(profile);
        }

        return userRepository.save(user);
    }
}
