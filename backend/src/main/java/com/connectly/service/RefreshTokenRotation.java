package com.connectly.service;

import com.connectly.entity.User;

public record RefreshTokenRotation(User user, String refreshToken) {}
