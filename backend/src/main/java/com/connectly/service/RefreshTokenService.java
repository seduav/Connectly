package com.connectly.service;

import com.connectly.entity.User;

public interface RefreshTokenService {

  String createRefreshToken(User user);

  RefreshTokenRotation rotateRefreshToken(String refreshToken);

  void revokeRefreshToken(String refreshToken);

  void revokeAllUserTokens(Long userId);
}
