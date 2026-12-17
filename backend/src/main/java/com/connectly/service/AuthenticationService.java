package com.connectly.service;

import com.connectly.dto.request.AuthenticationRequest;
import com.connectly.dto.response.AuthenticationResult;

public interface AuthenticationService {

  AuthenticationResult authenticate(AuthenticationRequest request);

  AuthenticationResult refresh(String refreshToken);

  void logout(String refreshToken);
}
