package com.connectly.dto.response;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;

class PostImageResponseTest {

  @Test
  void shouldCreatePostImageResponseSuccessfully() {

    PostImageResponse response = new PostImageResponse(1L, "/api/images/1", 0);

    assertNotNull(response);
    assertEquals(1L, response.id());
    assertEquals("/api/images/1", response.imageUrl());
    assertEquals(0, response.displayOrder());
  }

  @Test
  void shouldAllowNullIdAndImageUrl() {

    PostImageResponse response = new PostImageResponse(null, null, 0);

    assertNull(response.id());
    assertNull(response.imageUrl());
    assertEquals(0, response.displayOrder());
  }

  @Test
  void shouldSupportEquality() {

    PostImageResponse first = new PostImageResponse(1L, "/api/images/1", 0);

    PostImageResponse second = new PostImageResponse(1L, "/api/images/1", 0);

    assertEquals(first, second);
    assertEquals(first.hashCode(), second.hashCode());
  }

  @Test
  void shouldNotBeEqualWhenIdIsDifferent() {

    PostImageResponse first = new PostImageResponse(1L, "/api/images/1", 0);

    PostImageResponse second = new PostImageResponse(2L, "/api/images/1", 0);

    assertNotEquals(first, second);
  }

  @Test
  void shouldNotBeEqualWhenImageUrlIsDifferent() {

    PostImageResponse first = new PostImageResponse(1L, "/api/images/1", 0);

    PostImageResponse second = new PostImageResponse(1L, "/api/images/2", 0);

    assertNotEquals(first, second);
  }

  @Test
  void shouldNotBeEqualWhenDisplayOrderIsDifferent() {

    PostImageResponse first = new PostImageResponse(1L, "/api/images/1", 0);

    PostImageResponse second = new PostImageResponse(1L, "/api/images/1", 1);

    assertNotEquals(first, second);
  }

  @Test
  void shouldGenerateToString() {

    PostImageResponse response = new PostImageResponse(1L, "/api/images/1", 0);

    String result = response.toString();

    assertTrue(result.contains("id=1"));
    assertTrue(result.contains("imageUrl=/api/images/1"));
    assertTrue(result.contains("displayOrder=0"));
  }
}
