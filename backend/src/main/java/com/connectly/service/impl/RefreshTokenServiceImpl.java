package com.connectly.service.impl;

import com.connectly.entity.RefreshToken;
import com.connectly.entity.User;
import com.connectly.repository.RefreshTokenRepository;
import com.connectly.service.RefreshTokenRotation;
import com.connectly.service.RefreshTokenService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class RefreshTokenServiceImpl implements RefreshTokenService {

  private static final int TOKEN_BYTES = 32;

  private final RefreshTokenRepository refreshTokenRepository;

  private final SecureRandom secureRandom = new SecureRandom();

  @Value("${app.jwt.refresh-expiration:604800}")
  private long refreshExpiration;

  @Override
  @Transactional
  public String createRefreshToken(User user) {

    if (refreshExpiration <= 0) {
      throw new IllegalStateException("Refresh token expiration must be greater than zero");
    }

    String rawToken = generateSecureToken();

    RefreshToken refreshToken = new RefreshToken();

    refreshToken.setTokenHash(hashToken(rawToken));
    refreshToken.setUser(user);
    refreshToken.setExpiresAt(Instant.now().plusSeconds(refreshExpiration));

    refreshTokenRepository.save(refreshToken);

    return rawToken;
  }

  @Override
  @Transactional
  public RefreshTokenRotation rotateRefreshToken(String rawToken) {

    if (rawToken == null || rawToken.isBlank()) {
      throw new BadCredentialsException("Invalid refresh token");
    }

    String tokenHash = hashToken(rawToken);

    RefreshToken existingToken =
        refreshTokenRepository
            .findByTokenHashForUpdate(tokenHash)
            .orElseThrow(() -> new BadCredentialsException("Invalid refresh token"));

    if (existingToken.isExpired()) {
      throw new BadCredentialsException("Refresh token expired");
    }

    User user = existingToken.getUser();

    if (!user.isEnabled()) {
      throw new BadCredentialsException("Account is disabled");
    }

    String newRawToken = generateSecureToken();

    RefreshToken replacement = new RefreshToken();

    replacement.setTokenHash(hashToken(newRawToken));
    replacement.setUser(user);
    replacement.setExpiresAt(Instant.now().plusSeconds(refreshExpiration));

    refreshTokenRepository.delete(existingToken);
    refreshTokenRepository.flush();

    refreshTokenRepository.save(replacement);

    return new RefreshTokenRotation(user, newRawToken);
  }

  @Override
  @Transactional
  public void revokeRefreshToken(String rawToken) {

    if (rawToken == null || rawToken.isBlank()) {
      return;
    }

    refreshTokenRepository.deleteByTokenHash(hashToken(rawToken));
  }

  @Override
  @Transactional
  public void revokeAllUserTokens(Long userId) {

    refreshTokenRepository.deleteAllByUser_Id(userId);
  }

  private String generateSecureToken() {

    byte[] randomBytes = new byte[TOKEN_BYTES];

    secureRandom.nextBytes(randomBytes);

    return Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);
  }

  private String hashToken(String token) {

    try {
      MessageDigest digest = MessageDigest.getInstance("SHA-256");

      byte[] hash = digest.digest(token.getBytes(StandardCharsets.UTF_8));

      return HexFormat.of().formatHex(hash);

    } catch (NoSuchAlgorithmException exception) {
      throw new IllegalStateException("SHA-256 algorithm is unavailable", exception);
    }
  }
}
