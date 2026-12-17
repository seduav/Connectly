package com.connectly.dto.response;

import java.util.Arrays;
import java.util.Objects;
import org.springframework.http.MediaType;

public record ProfilePictureResponse(byte[] image, MediaType contentType) {

  @Override
  public boolean equals(Object obj) {
    if (this == obj) {
      return true;
    }

    if (!(obj instanceof ProfilePictureResponse other)) {
      return false;
    }

    return Arrays.equals(image, other.image) && Objects.equals(contentType, other.contentType);
  }

  @Override
  public int hashCode() {
    return 31 * Arrays.hashCode(image) + Objects.hashCode(contentType);
  }

  @Override
  public String toString() {
    return "ProfilePictureResponse[imageSize="
        + (image == null ? 0 : image.length)
        + ", contentType="
        + contentType
        + "]";
  }
}
