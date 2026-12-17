package com.connectly.controller;

import com.connectly.config.RefreshCookieConfig;
import com.connectly.dto.request.AuthenticationRequest;
import com.connectly.dto.response.AuthenticationResponse;
import com.connectly.dto.response.AuthenticationResult;
import com.connectly.dto.response.CsrfTokenResponse;
import com.connectly.security.AuthenticationCookieService;
import com.connectly.service.AuthenticationService;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthenticationController {

  private final AuthenticationService authenticationService;
  private final AuthenticationCookieService cookieService;
  private final RefreshCookieConfig cookieConfig;
  private final CsrfTokenRepository csrfTokenRepository;

  @Value("${app.jwt.refresh-expiration:604800}")
  private long refreshExpiration;

  @PostMapping("/login")
  public ResponseEntity<AuthenticationResponse> login(
      @Valid @RequestBody AuthenticationRequest request, HttpServletResponse response) {

    AuthenticationResult result = authenticationService.authenticate(request);

    cookieService.addRefreshCookie(response, result.refreshToken(), refreshExpiration);

    return ResponseEntity.ok(result.response());
  }

  @PostMapping("/refresh")
  public ResponseEntity<AuthenticationResponse> refresh(
      HttpServletRequest request, HttpServletResponse response) {

    String refreshToken = extractRefreshToken(request);

    AuthenticationResult result = authenticationService.refresh(refreshToken);

    cookieService.addRefreshCookie(response, result.refreshToken(), refreshExpiration);

    return ResponseEntity.ok(result.response());
  }

  @PostMapping("/logout")
  public ResponseEntity<Void> logout(HttpServletRequest request, HttpServletResponse response) {

    String refreshToken = extractRefreshToken(request);

    authenticationService.logout(refreshToken);

    cookieService.clearRefreshCookie(response);

    return ResponseEntity.noContent().build();
  }

  private String extractRefreshToken(HttpServletRequest request) {

    if (request.getCookies() == null) {
      throw new org.springframework.security.authentication.BadCredentialsException(
          "Refresh token is missing");
    }

    for (jakarta.servlet.http.Cookie cookie : request.getCookies()) {

      if (cookieConfig.getCookieName().equals(cookie.getName())) {
        return cookie.getValue();
      }
    }

    throw new org.springframework.security.authentication.BadCredentialsException(
        "Refresh token is missing");
  }

  @GetMapping("/csrf")
  public ResponseEntity<CsrfTokenResponse> csrf(HttpServletRequest request) {

    if (request.getCookies() != null) {

      for (Cookie cookie : request.getCookies()) {

        if ("XSRF-TOKEN".equals(cookie.getName())) {

          return ResponseEntity.ok(new CsrfTokenResponse(cookie.getValue()));
        }
      }
    }
    return ResponseEntity.noContent().build();
  }
}
