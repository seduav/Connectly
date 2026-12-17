package com.connectly.config;

import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

  @Bean
  public PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder();
  }

  @Bean
  public JwtAuthenticationConverter jwtAuthenticationConverter() {

    JwtGrantedAuthoritiesConverter authoritiesConverter = new JwtGrantedAuthoritiesConverter();

    authoritiesConverter.setAuthoritiesClaimName("role");
    authoritiesConverter.setAuthorityPrefix("ROLE_");

    JwtAuthenticationConverter converter = new JwtAuthenticationConverter();

    converter.setJwtGrantedAuthoritiesConverter(authoritiesConverter);

    return converter;
  }

  @Bean
  public CorsConfigurationSource corsConfigurationSource() {

    CorsConfiguration configuration = new CorsConfiguration();

    configuration.setAllowedOrigins(
        List.of("http://localhost:3000", "http://localhost:5173", "http://localhost:30080"));

    configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));

    configuration.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-XSRF-TOKEN"));

    configuration.setAllowCredentials(true);

    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();

    source.registerCorsConfiguration("/**", configuration);

    return source;
  }

  @SuppressWarnings("java:S3330")
  @Bean
  public CsrfTokenRepository csrfTokenRepository() {

    CookieCsrfTokenRepository repository = CookieCsrfTokenRepository.withHttpOnlyFalse();

    repository.setCookiePath("/");

    return repository;
  }

  @Bean
  public SpaCsrfTokenRequestHandler csrfTokenRequestHandler() {
    return new SpaCsrfTokenRequestHandler();
  }

  @SuppressWarnings("java:S4502")
  @Bean
  public SecurityFilterChain securityFilterChain(
      HttpSecurity http,
      JwtAuthenticationConverter jwtAuthenticationConverter,
      CsrfTokenRepository csrfTokenRepository,
      SpaCsrfTokenRequestHandler csrfTokenRequestHandler)
      throws Exception {

    http.cors(cors -> cors.configurationSource(corsConfigurationSource()))
        .csrf(
            csrf ->
                csrf.csrfTokenRepository(csrfTokenRepository)
                    .csrfTokenRequestHandler(csrfTokenRequestHandler)
                    .requireCsrfProtectionMatcher(
                        request -> {
                          if (!"POST".equalsIgnoreCase(request.getMethod())) {
                            return false;
                          }

                          String path = request.getServletPath();

                          return "/api/auth/refresh".equals(path)
                              || "/api/auth/logout".equals(path);
                        }))
        .sessionManagement(
            session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(
            auth ->
                auth.requestMatchers(HttpMethod.OPTIONS, "/**")
                    .permitAll()

                    // Public authentication
                    .requestMatchers(
                        HttpMethod.POST,
                        "/api/users/register",
                        "/api/auth/login",
                        "/api/auth/refresh",
                        "/api/auth/logout")
                    .permitAll()

                    // Public health checks
                    .requestMatchers("/actuator/health", "/actuator/health/**")
                    .permitAll()

                    // Admin endpoints
                    .requestMatchers("/api/admin/**")
                    .hasRole("ADMIN")

                    // Personal account endpoints
                    .requestMatchers("/api/users/me", "/api/users/me/**", "/api/users/suggestions")
                    .hasAnyRole("OPERATOR", "ADMIN")

                    // Public profiles and profile pictures
                    .requestMatchers(
                        HttpMethod.GET,
                        "/api/users/*/profile",
                        "/api/users/*/public-profile",
                        "/api/users/*/profile/picture")
                    .permitAll()

                    // Public post images
                    .requestMatchers(HttpMethod.GET, "/api/images/**")
                    .permitAll()

                    // Public posts
                    .requestMatchers(
                        HttpMethod.GET, "/api/posts", "/api/posts/*", "/api/posts/user/*")
                    .permitAll()

                    // Public comments
                    .requestMatchers(
                        HttpMethod.GET, "/api/posts/*/comments", "/api/posts/*/comments/*")
                    .permitAll()

                    // Public likes count
                    .requestMatchers(HttpMethod.GET, "/api/posts/*/likes/count")
                    .permitAll()
                    .requestMatchers(HttpMethod.GET, "/api/auth/csrf")
                    .permitAll()

                    // All other endpoints require authentication
                    .anyRequest()
                    .authenticated())
        .oauth2ResourceServer(
            oauth2 ->
                oauth2.jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter)));

    return http.build();
  }
}
