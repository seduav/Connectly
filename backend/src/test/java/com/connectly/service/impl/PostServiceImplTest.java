package com.connectly.service.impl;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.connectly.dto.request.PostCreateRequest;
import com.connectly.dto.request.PostUpdateRequest;
import com.connectly.dto.response.PostResponse;
import com.connectly.entity.Image;
import com.connectly.entity.Post;
import com.connectly.entity.User;
import com.connectly.exception.PostNotFoundException;
import com.connectly.exception.UserNotFoundException;
import com.connectly.mapper.PostMapper;
import com.connectly.repository.CommentRepository;
import com.connectly.repository.PostLikeRepository;
import com.connectly.repository.PostRepository;
import com.connectly.repository.UserRepository;
import com.connectly.service.ImageValidationService;
import java.io.IOException;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.multipart.MultipartFile;

@ExtendWith(MockitoExtension.class)
class PostServiceImplTest {

  @Mock private PostRepository postRepository;

  @Mock private UserRepository userRepository;

  @Mock private CommentRepository commentRepository;

  @Mock private PostLikeRepository postLikeRepository;

  @Mock private PostMapper postMapper;

  @InjectMocks private PostServiceImpl postService;

  @Mock private ImageValidationService imageValidationService;

  private User user;
  private Post post;
  private PostResponse postResponse;

  @BeforeEach
  void setUp() {

    user = new User();
    user.setId(1L);
    user.setUsername("testuser");
    user.setEmail("test@example.com");

    post = new Post();
    post.setId(1L);
    post.setContent("Test post content");
    post.setAuthor(user);

    postResponse = new PostResponse();
    postResponse.setId(1L);
    postResponse.setContent("Test post content");
    postResponse.setAuthorId(1L);
    postResponse.setAuthorUsername("testuser");
  }

  @Test
  void createPost_shouldCreatePostSuccessfully() {

    PostCreateRequest request = new PostCreateRequest();
    request.setContent("  Test post content  ");

    when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(user));

    when(postRepository.save(any(Post.class))).thenReturn(post);

    when(postMapper.toPostResponse(post)).thenReturn(postResponse);

    PostResponse result = postService.createPost("test@example.com", request);

    assertNotNull(result);
    assertEquals("Test post content", result.getContent());

    ArgumentCaptor<Post> captor = ArgumentCaptor.forClass(Post.class);

    verify(postRepository).save(captor.capture());

    assertEquals("Test post content", captor.getValue().getContent());

    assertEquals(user, captor.getValue().getAuthor());

    verify(postMapper).toPostResponse(post);
  }

  @Test
  void createPost_shouldThrowExceptionWhenUserDoesNotExist() {

    PostCreateRequest request = new PostCreateRequest();
    request.setContent("Test content");

    when(userRepository.findByEmail("unknown@example.com")).thenReturn(Optional.empty());

    assertThrows(
        UserNotFoundException.class, () -> postService.createPost("unknown@example.com", request));

    verify(postRepository, never()).save(any());
    verifyNoInteractions(postMapper);
  }

  @Test
  void getPostById_shouldReturnPostSuccessfully() {

    when(postRepository.findById(1L)).thenReturn(Optional.of(post));

    when(postMapper.toPostResponse(post)).thenReturn(postResponse);

    PostResponse result = postService.getPostById(1L);

    assertNotNull(result);
    assertEquals(1L, result.getId());

    verify(postRepository).findById(1L);
    verify(postMapper).toPostResponse(post);
  }

  @Test
  void getPostById_shouldThrowExceptionWhenPostDoesNotExist() {

    when(postRepository.findById(99L)).thenReturn(Optional.empty());

    assertThrows(PostNotFoundException.class, () -> postService.getPostById(99L));

    verifyNoInteractions(postMapper);
  }

  @Test
  void getAllPosts_shouldReturnAllPosts() {

    when(postRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(post));

    when(postMapper.toPostResponse(post)).thenReturn(postResponse);

    List<PostResponse> result = postService.getAllPosts();

    assertEquals(1, result.size());
    assertEquals(1L, result.get(0).getId());

    verify(postRepository).findAllByOrderByCreatedAtDesc();
    verify(postMapper).toPostResponse(post);
  }

  @Test
  void getPostsByUser_shouldReturnUserPosts() {

    when(postRepository.findByAuthorIdOrderByCreatedAtDesc(1L)).thenReturn(List.of(post));

    when(postMapper.toPostResponse(post)).thenReturn(postResponse);

    List<PostResponse> result = postService.getPostsByUser(1L);

    assertEquals(1, result.size());

    verify(postRepository).findByAuthorIdOrderByCreatedAtDesc(1L);
  }

  @Test
  void updatePost_shouldUpdatePostSuccessfully() {

    PostUpdateRequest request = new PostUpdateRequest();
    request.setContent("Updated content");

    when(postRepository.findByIdAndAuthorEmail(1L, "test@example.com"))
        .thenReturn(Optional.of(post));

    when(postRepository.save(post)).thenReturn(post);

    PostResponse updatedResponse = new PostResponse();
    updatedResponse.setId(1L);
    updatedResponse.setContent("Updated content");

    when(postMapper.toPostResponse(post)).thenReturn(updatedResponse);

    PostResponse result = postService.updatePost(1L, "test@example.com", request);

    assertEquals("Updated content", post.getContent());
    assertEquals("Updated content", result.getContent());

    verify(postRepository).save(post);
    verify(postMapper).toPostResponse(post);
  }

  @Test
  void updatePost_shouldThrowExceptionWhenUserDoesNotOwnPost() {

    PostUpdateRequest request = new PostUpdateRequest();
    request.setContent("Updated content");

    when(postRepository.findByIdAndAuthorEmail(1L, "another@example.com"))
        .thenReturn(Optional.empty());

    assertThrows(
        PostNotFoundException.class,
        () -> postService.updatePost(1L, "another@example.com", request));

    verify(postRepository, never()).save(any());
    verifyNoInteractions(postMapper);
  }

  @Test
  void deletePost_shouldDeletePostSuccessfully() {

    when(postRepository.findByIdAndAuthorEmail(1L, "test@example.com"))
        .thenReturn(Optional.of(post));

    postService.deletePost(1L, "test@example.com");

    verify(postRepository).delete(post);
  }

  @Test
  void deletePost_shouldThrowExceptionWhenUserDoesNotOwnPost() {

    when(postRepository.findByIdAndAuthorEmail(1L, "another@example.com"))
        .thenReturn(Optional.empty());

    assertThrows(
        PostNotFoundException.class, () -> postService.deletePost(1L, "another@example.com"));

    verify(postRepository, never()).delete(any());
  }

  @Test
  void uploadPostImages_shouldUploadImagesSuccessfully() throws Exception {

    byte[] imageBytes = "test-image".getBytes();

    MultipartFile file = new MockMultipartFile("file", "photo.jpg", "image/jpeg", imageBytes);

    when(postRepository.findById(1L)).thenReturn(Optional.of(post));
    when(imageValidationService.validate(imageBytes)).thenReturn("image/jpeg");

    postService.uploadPostImages(1L, "test@example.com", List.of(file));

    assertEquals(1, post.getImages().size());

    Image uploadedImage = post.getImages().get(0).getImage();

    assertArrayEquals(imageBytes, uploadedImage.getImageData());
    assertEquals("image/jpeg", uploadedImage.getContentType());
    assertEquals(imageBytes.length, uploadedImage.getFileSize());

    verify(postRepository).save(post);
  }

  @Test
  void uploadPostImages_shouldRejectEmptyFileList() {

    assertThrows(
        IllegalArgumentException.class,
        () -> postService.uploadPostImages(1L, "test@example.com", List.of()));

    verifyNoInteractions(postRepository);
  }

  @Test
  void uploadPostImages_shouldThrowWhenPostDoesNotExist() {

    MultipartFile file =
        new MockMultipartFile("file", "photo.jpg", "image/jpeg", new byte[] {1, 2, 3});

    when(postRepository.findById(1L)).thenReturn(Optional.empty());

    assertThrows(
        PostNotFoundException.class,
        () -> postService.uploadPostImages(1L, "test@example.com", List.of(file)));

    verify(postRepository, never()).save(any());
  }

  @Test
  void uploadPostImages_shouldRejectUnauthorizedUser() {

    MultipartFile file =
        new MockMultipartFile("file", "photo.jpg", "image/jpeg", new byte[] {1, 2, 3});

    when(postRepository.findById(1L)).thenReturn(Optional.of(post));

    assertThrows(
        AccessDeniedException.class,
        () -> postService.uploadPostImages(1L, "another@example.com", List.of(file)));

    verify(postRepository, never()).save(any());
  }

  @Test
  void uploadPostImages_shouldRejectMoreThanTenImages() {

    for (int i = 0; i < 10; i++) {
      post.addImage(new Image());
    }

    MultipartFile file =
        new MockMultipartFile("file", "photo.jpg", "image/jpeg", new byte[] {1, 2, 3});

    when(postRepository.findById(1L)).thenReturn(Optional.of(post));

    assertThrows(
        IllegalArgumentException.class,
        () -> postService.uploadPostImages(1L, "test@example.com", List.of(file)));

    verifyNoInteractions(imageValidationService);
    verify(postRepository, never()).save(any());
  }

  @Test
  void uploadPostImages_shouldThrowWhenFileCannotBeRead() throws Exception {

    MultipartFile file = mock(MultipartFile.class);

    when(file.getBytes()).thenThrow(new IOException("Read error"));
    when(postRepository.findById(1L)).thenReturn(Optional.of(post));

    assertThrows(
        IllegalStateException.class,
        () -> postService.uploadPostImages(1L, "test@example.com", List.of(file)));

    verify(postRepository, never()).save(any());
  }

  @Test
  void deletePostImage_shouldRemoveImageSuccessfully() {

    Image image = new Image();
    image.setId(10L);

    post.addImage(image);

    when(postRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(post));

    postService.deletePostImage(1L, 10L, "test@example.com");

    assertTrue(post.getImages().isEmpty());

    verify(postRepository, times(2)).flush();
  }

  @Test
  void deletePostImage_shouldRejectUnauthorizedUser() {

    when(postRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(post));

    assertThrows(
        AccessDeniedException.class,
        () -> postService.deletePostImage(1L, 10L, "another@example.com"));

    verify(postRepository, never()).flush();
  }

  @Test
  void deletePostImage_shouldThrowWhenImageDoesNotExist() {

    when(postRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(post));

    assertThrows(
        IllegalArgumentException.class,
        () -> postService.deletePostImage(1L, 999L, "test@example.com"));

    verify(postRepository, never()).flush();
  }

  @Test
  void deletePostImage_shouldThrowWhenPostDoesNotExist() {

    when(postRepository.findByIdForUpdate(1L)).thenReturn(Optional.empty());

    assertThrows(
        PostNotFoundException.class,
        () -> postService.deletePostImage(1L, 10L, "test@example.com"));

    verify(postRepository, never()).flush();
  }

  @Test
  void deletePostImage_shouldReorderRemainingImages() {

    Image firstImage = new Image();
    firstImage.setId(10L);

    Image secondImage = new Image();
    secondImage.setId(20L);

    Image thirdImage = new Image();
    thirdImage.setId(30L);

    post.addImage(firstImage);
    post.addImage(secondImage);
    post.addImage(thirdImage);

    when(postRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(post));

    // Also verifies case-insensitive email comparison.
    postService.deletePostImage(1L, 20L, "TEST@EXAMPLE.COM");

    assertEquals(2, post.getImages().size());

    assertSame(firstImage, post.getImages().get(0).getImage());
    assertSame(thirdImage, post.getImages().get(1).getImage());

    assertEquals(0, post.getImages().get(0).getDisplayOrder());
    assertEquals(1, post.getImages().get(1).getDisplayOrder());

    verify(postRepository).findByIdForUpdate(1L);
    verify(postRepository, times(2)).flush();
  }

  @Test
  void uploadPostImages_shouldRejectNullFileList() {

    assertThrows(
        IllegalArgumentException.class,
        () -> postService.uploadPostImages(1L, "test@example.com", null));

    verifyNoInteractions(postRepository);
  }

  @Test
  void uploadPostImages_shouldUploadMultipleImages() throws Exception {

    byte[] firstBytes = {1, 2, 3};
    byte[] secondBytes = {4, 5, 6};

    MultipartFile firstFile = new MockMultipartFile("files", "first.jpg", "image/jpeg", firstBytes);

    MultipartFile secondFile =
        new MockMultipartFile("files", "second.png", "image/png", secondBytes);

    when(postRepository.findById(1L)).thenReturn(Optional.of(post));

    when(imageValidationService.validate(firstBytes)).thenReturn("image/jpeg");

    when(imageValidationService.validate(secondBytes)).thenReturn("image/png");

    postService.uploadPostImages(1L, "test@example.com", List.of(firstFile, secondFile));

    assertEquals(2, post.getImages().size());

    assertEquals(0, post.getImages().get(0).getDisplayOrder());
    assertEquals(1, post.getImages().get(1).getDisplayOrder());

    verify(imageValidationService, times(2)).validate(any(byte[].class));
    verify(postRepository).save(post);
  }
}
