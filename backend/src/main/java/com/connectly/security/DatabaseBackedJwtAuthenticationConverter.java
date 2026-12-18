package com.connectly.security;

import com.connectly.entity.User;
import com.connectly.repository.UserRepository;
import java.util.Collection;
import java.util.Locale;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

@Component
public class DatabaseBackedJwtAuthenticationConverter
    implements Converter<Jwt, AbstractAuthenticationToken> {

  private final UserRepository userRepository;

  public DatabaseBackedJwtAuthenticationConverter(UserRepository userRepository) {
    this.userRepository = userRepository;
  }

  @Override
  public AbstractAuthenticationToken convert(Jwt jwt) {

    String email = jwt.getSubject();

    if (email == null || email.isBlank()) {
      throw new BadCredentialsException("Invalid authentication token");
    }

    User user =
        userRepository
            .findByEmail(email.trim().toLowerCase(Locale.ROOT))
            .orElseThrow(() -> new BadCredentialsException("Invalid authentication token"));

    if (!user.isEnabled()) {
      throw new DisabledException("Account is disabled");
    }

    Collection<GrantedAuthority> authorities =
        java.util.List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()));

    return new JwtAuthenticationToken(jwt, authorities, user.getEmail());
  }
}
