package com.connectly.entity;

import static org.junit.jupiter.api.Assertions.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class PostTest {

  @Test
  void shouldInitializeCollectionsWhenCreated() {
    Post post = new Post();

    assertNotNull(post.getComments());
    assertNotNull(post.getLikes());

    assertTrue(post.getComments().isEmpty());
    assertTrue(post.getLikes().isEmpty());
  }

  @Test
  void shouldInitializeTimestampsOnCreate() {
    Post post = new Post();

    LocalDateTime before = LocalDateTime.now();

    post.onCreate();

    LocalDateTime after = LocalDateTime.now();

    assertNotNull(post.getCreatedAt());
    assertNotNull(post.getUpdatedAt());

    assertEquals(post.getCreatedAt(), post.getUpdatedAt());

    assertFalse(post.getCreatedAt().isBefore(before));
    assertFalse(post.getCreatedAt().isAfter(after));
  }

  @Test
  void shouldUpdateUpdatedAtOnUpdate() throws InterruptedException {
    Post post = new Post();

    post.onCreate();

    LocalDateTime originalCreatedAt = post.getCreatedAt();
    LocalDateTime originalUpdatedAt = post.getUpdatedAt();

    Thread.sleep(2);

    post.onUpdate();

    assertEquals(originalCreatedAt, post.getCreatedAt());
    assertTrue(post.getUpdatedAt().isAfter(originalUpdatedAt));
  }

  @Test
  void shouldAllowSettingAuthor() {
    Post post = new Post();
    User user = new User();

    post.setAuthor(user);

    assertSame(user, post.getAuthor());
  }

  @Test
  void shouldAllowSettingComments() {
    Post post = new Post();
    List<Comment> comments = new ArrayList<>();

    post.setComments(comments);

    assertSame(comments, post.getComments());
  }

  @Test
  void shouldAllowSettingLikes() {
    Post post = new Post();
    List<PostLike> likes = new ArrayList<>();

    post.setLikes(likes);

    assertSame(likes, post.getLikes());
  }

  @Test
  void shouldAllowNullAuthor() {
    Post post = new Post();

    assertDoesNotThrow(() -> post.setAuthor(null));

    assertNull(post.getAuthor());
  }

  @Test
  void shouldAllowNullCollections() {
    Post post = new Post();

    post.setComments(null);
    post.setLikes(null);

    assertNull(post.getComments());
    assertNull(post.getLikes());
  }

  @Test
  void shouldInitializeImagesWhenCreated() {
    Post post = new Post();

    assertNotNull(post.getImages());
    assertTrue(post.getImages().isEmpty());
  }

  @Test
  void addImage_shouldCreatePostImageRelationship() {
    Post post = new Post();
    Image image = new Image();

    post.addImage(image);

    assertEquals(1, post.getImages().size());

    PostImage postImage = post.getImages().get(0);

    assertSame(post, postImage.getPost());
    assertSame(image, postImage.getImage());
    assertEquals(0, postImage.getDisplayOrder());
  }

  @Test
  void addImage_shouldAssignSequentialDisplayOrders() {
    Post post = new Post();

    Image firstImage = new Image();
    Image secondImage = new Image();
    Image thirdImage = new Image();

    post.addImage(firstImage);
    post.addImage(secondImage);
    post.addImage(thirdImage);

    assertEquals(3, post.getImages().size());

    assertEquals(0, post.getImages().get(0).getDisplayOrder());
    assertEquals(1, post.getImages().get(1).getDisplayOrder());
    assertEquals(2, post.getImages().get(2).getDisplayOrder());
  }

  @Test
  void removeImage_shouldRemovePostImageAndClearPostRelationship() {
    Post post = new Post();
    Image image = new Image();

    post.addImage(image);

    PostImage postImage = post.getImages().get(0);

    post.removeImage(postImage);

    assertTrue(post.getImages().isEmpty());
    assertNull(postImage.getPost());

    // The image itself is not cleared by removeImage().
    assertSame(image, postImage.getImage());
  }

  @Test
  void removeImage_shouldNotRemoveOtherImages() {
    Post post = new Post();

    Image firstImage = new Image();
    Image secondImage = new Image();

    post.addImage(firstImage);
    post.addImage(secondImage);

    PostImage firstPostImage = post.getImages().get(0);
    PostImage secondPostImage = post.getImages().get(1);

    post.removeImage(firstPostImage);

    assertEquals(1, post.getImages().size());
    assertSame(secondPostImage, post.getImages().get(0));
    assertNull(firstPostImage.getPost());
    assertSame(post, secondPostImage.getPost());
  }

  @Test
  void removeImage_shouldClearRelationshipEvenWhenImageIsNotInCollection() {
    Post post = new Post();
    PostImage postImage = new PostImage();

    postImage.setPost(post);

    post.removeImage(postImage);

    assertTrue(post.getImages().isEmpty());
    assertNull(postImage.getPost());
  }
}
