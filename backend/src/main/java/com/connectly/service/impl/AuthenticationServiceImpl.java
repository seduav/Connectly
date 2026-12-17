package com.connectly.service.impl;

import com.connectly.dto.request.AuthenticationRequest;
import com.connectly.dto.response.AuthenticationResponse;
import com.connectly.dto.response.AuthenticationResult;
import com.connectly.entity.User;
import com.connectly.repository.UserRepository;
import com.connectly.security.JwtService;
import com.connectly.service.AuthenticationService;
import com.connectly.service.RefreshTokenRotation;
import com.connectly.service.RefreshTokenService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AuthenticationServiceImpl implements AuthenticationService {

  private final UserRepository userRepository;
  private final PasswordEncoder passwordEncoder;
  private final JwtService jwtService;
  private final RefreshTokenService refreshTokenService;

  @Override
  @Transactional
  public AuthenticationResult authenticate(AuthenticationRequest request) {

    String email = request.getEmail().trim().toLowerCase();

    User user =
        userRepository
            .findByEmail(email)
            .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));

    if (!user.isEnabled() || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
      throw new BadCredentialsException("Invalid email or password");
    }

    String accessToken = jwtService.generateToken(user);
    String refreshToken = refreshTokenService.createRefreshToken(user);

    AuthenticationResponse response =
        new AuthenticationResponse(accessToken, "Bearer", jwtService.getExpirationTime());

    return new AuthenticationResult(response, refreshToken);
  }

  @Override
  @Transactional
  public AuthenticationResult refresh(String refreshToken) {

    RefreshTokenRotation rotation = refreshTokenService.rotateRefreshToken(refreshToken);

    String accessToken = jwtService.generateToken(rotation.user());

    AuthenticationResponse response =
        new AuthenticationResponse(accessToken, "Bearer", jwtService.getExpirationTime());

    return new AuthenticationResult(response, rotation.refreshToken());
  }

  @Override
  @Transactional
  public void logout(String refreshToken) {
    refreshTokenService.revokeRefreshToken(refreshToken);
  }
}
