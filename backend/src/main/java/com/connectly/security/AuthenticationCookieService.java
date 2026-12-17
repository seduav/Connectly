package com.connectly.security;

import com.connectly.config.RefreshCookieConfig;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Duration;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthenticationCookieService {

  private static final String COOKIE_NAME = "connectly_refresh";

  private final RefreshCookieConfig cookieConfig;

  public void addRefreshCookie(HttpServletResponse response, String token, long expirationSeconds) {

    ResponseCookie cookie =
        ResponseCookie.from(COOKIE_NAME, token)
            .httpOnly(true)
            .secure(cookieConfig.isSecure())
            .sameSite(cookieConfig.getSameSite())
            .path(cookieConfig.getPath())
            .maxAge(Duration.ofSeconds(expirationSeconds))
            .build();

    response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
  }

  public void clearRefreshCookie(HttpServletResponse response) {

    ResponseCookie cookie =
        ResponseCookie.from(COOKIE_NAME, "")
            .httpOnly(true)
            .secure(cookieConfig.isSecure())
            .sameSite(cookieConfig.getSameSite())
            .path(cookieConfig.getPath())
            .maxAge(Duration.ZERO)
            .build();

    response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
  }

  public String getCookieName() {
    return COOKIE_NAME;
  }
}
