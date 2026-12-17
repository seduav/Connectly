package com.connectly.service.impl;

import com.connectly.dto.request.PostCreateRequest;
import com.connectly.dto.request.PostUpdateRequest;
import com.connectly.dto.response.PostResponse;
import com.connectly.entity.Image;
import com.connectly.entity.Post;
import com.connectly.entity.PostImage;
import com.connectly.entity.User;
import com.connectly.exception.PostNotFoundException;
import com.connectly.exception.UserNotFoundException;
import com.connectly.mapper.PostMapper;
import com.connectly.repository.CommentRepository;
import com.connectly.repository.PostLikeRepository;
import com.connectly.repository.PostRepository;
import com.connectly.repository.UserRepository;
import com.connectly.service.ImageValidationService;
import com.connectly.service.PostService;
import java.io.IOException;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PostServiceImpl implements PostService {

  private final PostRepository postRepository;
  private final UserRepository userRepository;
  private final CommentRepository commentRepository;
  private final PostLikeRepository postLikeRepository;
  private final PostMapper postMapper;

  private final ImageValidationService imageValidationService;

  @Override
  @Transactional
  public PostResponse createPost(String authorEmail, PostCreateRequest request) {

    User author =
        userRepository
            .findByEmail(authorEmail)
            .orElseThrow(() -> new UserNotFoundException("Authenticated user not found"));

    Post post = new Post();

    post.setContent(request.getContent().trim());
    post.setAuthor(author);

    Post savedPost = postRepository.save(post);

    log.info("Post created successfully. Post ID: {}, Author: {}", savedPost.getId(), authorEmail);

    return postMapper.toPostResponse(savedPost);
  }

  @Override
  public PostResponse getPostById(Long postId) {

    Post post = findPostById(postId);

    return postMapper.toPostResponse(post);
  }

  @Override
  public List<PostResponse> getAllPosts() {

    return postRepository.findAllByOrderByCreatedAtDesc().stream()
        .map(postMapper::toPostResponse)
        .toList();
  }

  @Override
  public List<PostResponse> getPostsByUser(Long userId) {

    return postRepository.findByAuthorIdOrderByCreatedAtDesc(userId).stream()
        .map(postMapper::toPostResponse)
        .toList();
  }

  @Override
  @Transactional
  public PostResponse updatePost(Long postId, String authorEmail, PostUpdateRequest request) {

    Post post = findPostByIdAndAuthor(postId, authorEmail);

    post.setContent(request.getContent().trim());

    Post updatedPost = postRepository.save(post);

    log.info("Post updated successfully. Post ID: {}, Author: {}", postId, authorEmail);

    return postMapper.toPostResponse(updatedPost);
  }

  @Override
  @Transactional
  public void deletePost(Long postId, String authorEmail) {

    Post post = findPostByIdAndAuthor(postId, authorEmail);

    postRepository.delete(post);

    log.info("Post deleted successfully. Post ID: {}, Author: {}", postId, authorEmail);
  }

  private Post findPostById(Long postId) {

    return postRepository
        .findById(postId)
        .orElseThrow(() -> new PostNotFoundException("Post not found with ID: " + postId));
  }

  private Post findPostByIdAndAuthor(Long postId, String authorEmail) {

    return postRepository
        .findByIdAndAuthorEmail(postId, authorEmail)
        .orElseThrow(() -> new PostNotFoundException("Post not found"));
  }

  @Override
  @Transactional
  public void uploadPostImages(Long postId, String currentUserEmail, List<MultipartFile> files) {

    if (files == null || files.isEmpty()) {
      throw new IllegalArgumentException("At least one image is required");
    }

    Post post =
        postRepository
            .findById(postId)
            .orElseThrow(() -> new PostNotFoundException("Post not found"));

    if (!post.getAuthor().getEmail().equalsIgnoreCase(currentUserEmail)) {
      throw new AccessDeniedException("You can only add images to your own posts");
    }

    if (post.getImages().size() + files.size() > 10) {
      throw new IllegalArgumentException("A post cannot contain more than 10 images");
    }

    for (MultipartFile file : files) {

      try {
        byte[] imageBytes = file.getBytes();

        String contentType = imageValidationService.validate(imageBytes);

        Image image = new Image();
        image.setImageData(imageBytes);
        image.setContentType(contentType);
        image.setFileSize(imageBytes.length);

        post.addImage(image);

      } catch (IOException e) {
        throw new IllegalStateException("Could not process post image", e);
      }
    }

    postRepository.save(post);
  }

  @Override
  @Transactional
  public void deletePostImage(Long postId, Long imageId, String currentUserEmail) {

    Post post =
        postRepository
            .findByIdForUpdate(postId)
            .orElseThrow(() -> new PostNotFoundException("Post not found"));

    if (!post.getAuthor().getEmail().equalsIgnoreCase(currentUserEmail)) {
      throw new AccessDeniedException("You can only modify your own posts");
    }

    PostImage postImage =
        post.getImages().stream()
            .filter(image -> image.getImage().getId().equals(imageId))
            .findFirst()
            .orElseThrow(() -> new IllegalArgumentException("Image not found in this post"));

    // Remove the association and its associated Image.
    post.removeImage(postImage);

    // Phase 1: Move remaining images to temporary positions.
    int offset = 100;

    for (int i = 0; i < post.getImages().size(); i++) {
      post.getImages().get(i).setDisplayOrder(offset + i);
    }

    postRepository.flush();

    // Phase 2: Assign consecutive positions.
    for (int i = 0; i < post.getImages().size(); i++) {
      post.getImages().get(i).setDisplayOrder(i);
    }

    postRepository.flush();
  }
}
