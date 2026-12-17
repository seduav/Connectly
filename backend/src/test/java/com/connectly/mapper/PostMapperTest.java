package com.connectly.mapper;

import static org.junit.jupiter.api.Assertions.*;

import com.connectly.dto.response.PostResponse;
import com.connectly.entity.Image;
import com.connectly.entity.Post;
import com.connectly.entity.Profile;
import com.connectly.entity.User;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;

class PostMapperTest {

  private final PostMapper mapper = Mappers.getMapper(PostMapper.class);

  @Test
  void toPostResponse_shouldReturnNullWhenPostIsNull() {
    assertNull(mapper.toPostResponse(null));
  }

  @Test
  void toPostResponse_shouldMapPostWithAuthor() {

    User author = new User();
    author.setId(1L);
    author.setUsername("john");

    Post post = new Post();
    post.setId(10L);
    post.setContent("Hello Connectly!");
    post.setAuthor(author);

    PostResponse response = mapper.toPostResponse(post);

    assertNotNull(response);
    assertEquals(10L, response.getId());
    assertEquals("Hello Connectly!", response.getContent());
    assertEquals(1L, response.getAuthorId());
    assertEquals("john", response.getAuthorUsername());
    assertNull(response.getAuthorProfilePictureUrl());
  }

  @Test
  void toPostResponse_shouldMapPostWithAuthorProfilePicture() {

    Image image = new Image();
    image.setId(10L);
    image.setContentType("image/jpeg");

    Profile profile = new Profile();
    profile.setProfilePicture(image);

    User author = new User();
    author.setId(1L);
    author.setUsername("john");
    author.setProfile(profile);

    Post post = new Post();
    post.setId(10L);
    post.setContent("Hello Connectly!");
    post.setAuthor(author);

    PostResponse response = mapper.toPostResponse(post);

    assertNotNull(response);
    assertEquals(1L, response.getAuthorId());
    assertEquals("john", response.getAuthorUsername());
    assertEquals("/api/users/1/profile/picture", response.getAuthorProfilePictureUrl());
  }

  @Test
  void toPostResponse_shouldMapPostWithoutAuthor() {

    Post post = new Post();
    post.setId(20L);
    post.setContent("Post without author");
    post.setAuthor(null);

    PostResponse response = mapper.toPostResponse(post);

    assertNotNull(response);
    assertEquals(20L, response.getId());
    assertEquals("Post without author", response.getContent());
    assertNull(response.getAuthorId());
    assertNull(response.getAuthorUsername());
    assertNull(response.getAuthorProfilePictureUrl());
  }

  @Test
  void toPostResponse_shouldHandleAuthorWithoutProfile() {

    User author = new User();
    author.setId(1L);
    author.setUsername("john");
    author.setProfile(null);

    Post post = new Post();
    post.setId(30L);
    post.setContent("No profile");
    post.setAuthor(author);

    PostResponse response = mapper.toPostResponse(post);

    assertNotNull(response);
    assertEquals(1L, response.getAuthorId());
    assertNull(response.getAuthorProfilePictureUrl());
  }

  @Test
  void toPostResponse_shouldHandleAuthorWithoutProfilePicture() {

    Profile profile = new Profile();

    User author = new User();
    author.setId(1L);
    author.setUsername("john");
    author.setProfile(profile);

    Post post = new Post();
    post.setId(40L);
    post.setContent("No picture");
    post.setAuthor(author);

    PostResponse response = mapper.toPostResponse(post);

    assertNotNull(response);
    assertNull(response.getAuthorProfilePictureUrl());
  }
}
