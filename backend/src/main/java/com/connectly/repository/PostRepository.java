package com.connectly.repository;

import com.connectly.entity.Post;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PostRepository extends JpaRepository<Post, Long> {

  // Retrieve one post with its author and image associations.
  @Override
  @EntityGraph(attributePaths = {"author", "images"})
  Optional<Post> findById(Long id);

  // Retrieve all posts with their authors and image associations.
  @EntityGraph(attributePaths = {"author", "images"})
  List<Post> findAllByOrderByCreatedAtDesc();

  // Retrieve posts belonging to a particular user.
  @EntityGraph(attributePaths = {"author", "images"})
  List<Post> findByAuthorIdOrderByCreatedAtDesc(Long authorId);

  // Retrieve a post belonging to a particular author.
  @EntityGraph(attributePaths = {"author", "images"})
  Optional<Post> findByIdAndAuthorEmail(Long id, String email);

  // Lock a post while modifying its images.
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @EntityGraph(attributePaths = {"author", "images"})
  @Query("SELECT p FROM Post p WHERE p.id = :postId")
  Optional<Post> findByIdForUpdate(@Param("postId") Long postId);

  boolean existsByAuthorId(Long authorId);
}
