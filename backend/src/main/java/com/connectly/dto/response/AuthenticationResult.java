package com.connectly.dto.response;

public record AuthenticationResult(AuthenticationResponse response, String refreshToken) {}
