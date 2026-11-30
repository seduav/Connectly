package com.connectly.controller;

import com.connectly.dto.request.ProfileUpdateRequest;
import com.connectly.dto.request.RegistrationRequest;
import com.connectly.dto.response.ProfileResponse;
import com.connectly.dto.response.RegistrationResponse;
import com.connectly.dto.response.CurrentUserResponse;
import com.connectly.dto.response.UserSuggestionResponse;
import com.connectly.dto.response.PublicProfileResponse;
import com.connectly.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @PostMapping("/register")
    public ResponseEntity<RegistrationResponse> registerUser(
            @Valid @RequestBody RegistrationRequest request
    ) {

        RegistrationResponse response =
                userService.registerUser(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // Public profile retrieval
    @GetMapping("/{userId}/profile")
    public ResponseEntity<ProfileResponse> getUserProfile(
            @PathVariable Long userId
    ) {

        return ResponseEntity.ok(
                userService.getUserProfile(userId)
        );
    }

    // Public profile retrieval with additional public information
    @GetMapping("/{userId}/public-profile")
    public ResponseEntity<PublicProfileResponse> getPublicUserProfile(
            @PathVariable Long userId
    ) {

        PublicProfileResponse response =
                userService.getPublicUserProfile(userId);

        return ResponseEntity.ok(response);
    }

    // Authenticated account operations
    @GetMapping("/me/profile")
    @PreAuthorize("hasAnyRole('OPERATOR', 'ADMIN')")
    public ResponseEntity<ProfileResponse> getMyProfile(
            @AuthenticationPrincipal Jwt jwt
    ) {

        return ResponseEntity.ok(
                userService.getMyProfile(jwt.getSubject())
        );
    }

    @PutMapping("/me/profile")
    @PreAuthorize("hasAnyRole('OPERATOR', 'ADMIN')")
    public ResponseEntity<ProfileResponse> updateMyProfile(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ProfileUpdateRequest request
    ) {

        return ResponseEntity.ok(
                userService.updateMyProfile(
                        jwt.getSubject(),
                        request
                )
        );
    }

    @GetMapping("/me")
    @PreAuthorize("hasAnyRole('OPERATOR', 'ADMIN')")
    public ResponseEntity<CurrentUserResponse> getCurrentUser(
            @AuthenticationPrincipal Jwt jwt
    ) {

        return ResponseEntity.ok(
                userService.getCurrentUser(jwt.getSubject())
        );
    }

    @GetMapping("/suggestions")
    @PreAuthorize("hasAnyRole('OPERATOR', 'ADMIN')")
    public ResponseEntity<List<UserSuggestionResponse>> getRandomUsers(
            @AuthenticationPrincipal Jwt jwt
    ) {

        return ResponseEntity.ok(
                userService.getRandomUsers(jwt.getSubject(), 6)
        );
    }
}
