package com.connectly.controller;

import com.connectly.dto.request.PostCreateRequest;
import com.connectly.dto.request.PostUpdateRequest;
import com.connectly.dto.response.PostResponse;
import com.connectly.service.PostService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/posts")
@RequiredArgsConstructor
public class PostController {

  private final PostService postService;

  // Authenticated users can create posts
  @PostMapping
  @PreAuthorize("hasAnyRole('OPERATOR', 'ADMIN')")
  public ResponseEntity<PostResponse> createPost(
      @AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PostCreateRequest request) {

    PostResponse response = postService.createPost(jwt.getSubject(), request);

    return ResponseEntity.status(HttpStatus.CREATED).body(response);
  }

  @PostMapping(value = "/{postId}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  @PreAuthorize("hasAnyRole('OPERATOR', 'ADMIN')")
  public ResponseEntity<Void> uploadPostImages(
      @PathVariable Long postId,
      @AuthenticationPrincipal Jwt jwt,
      @RequestParam("files") List<MultipartFile> files) {

    postService.uploadPostImages(postId, jwt.getSubject(), files);

    return ResponseEntity.ok().build();
  }

  @DeleteMapping("/{postId}/images/{imageId}")
  @PreAuthorize("hasAnyRole('OPERATOR', 'ADMIN')")
  public ResponseEntity<Void> deletePostImage(
      @PathVariable Long postId, @PathVariable Long imageId, @AuthenticationPrincipal Jwt jwt) {

    postService.deletePostImage(postId, imageId, jwt.getSubject());

    return ResponseEntity.noContent().build();
  }

  // Anyone can view an individual post
  @GetMapping("/{postId}")
  public ResponseEntity<PostResponse> getPostById(@PathVariable Long postId) {

    return ResponseEntity.ok(postService.getPostById(postId));
  }

  // Anyone can view all posts
  @GetMapping
  public ResponseEntity<List<PostResponse>> getAllPosts() {

    return ResponseEntity.ok(postService.getAllPosts());
  }

  // Anyone can view posts belonging to a user
  @GetMapping("/user/{userId}")
  public ResponseEntity<List<PostResponse>> getPostsByUser(@PathVariable Long userId) {

    return ResponseEntity.ok(postService.getPostsByUser(userId));
  }

  // Authenticated users can update posts
  @PutMapping("/{postId}")
  @PreAuthorize("hasAnyRole('OPERATOR', 'ADMIN')")
  public ResponseEntity<PostResponse> updatePost(
      @PathVariable Long postId,
      @AuthenticationPrincipal Jwt jwt,
      @Valid @RequestBody PostUpdateRequest request) {

    return ResponseEntity.ok(postService.updatePost(postId, jwt.getSubject(), request));
  }

  // Authenticated users can delete posts
  @DeleteMapping("/{postId}")
  @PreAuthorize("hasAnyRole('OPERATOR', 'ADMIN')")
  public ResponseEntity<Void> deletePost(
      @PathVariable Long postId, @AuthenticationPrincipal Jwt jwt) {

    postService.deletePost(postId, jwt.getSubject());

    return ResponseEntity.noContent().build();
  }
}
