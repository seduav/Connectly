package com.connectly.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RefreshCookieConfig {

  public static final String COOKIE_NAME = "connectly_refresh";

  @Value("${app.jwt.refresh-cookie.secure:false}")
  private boolean secure;

  @Value("${app.jwt.refresh-cookie.same-site:Lax}")
  private String sameSite;

  @Value("${app.jwt.refresh-cookie.path:/api/auth}")
  private String path;

  public boolean isSecure() {
    return secure;
  }

  public String getSameSite() {
    return sameSite;
  }

  public String getPath() {
    return path;
  }

  public String getCookieName() {
    return COOKIE_NAME;
  }
}
