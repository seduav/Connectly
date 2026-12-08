package com.connectly.repository;

import com.connectly.entity.Post;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PostRepository extends JpaRepository<Post, Long> {

  boolean existsByAuthorId(Long authorId);

  List<Post> findAllByOrderByCreatedAtDesc();

  List<Post> findByAuthorIdOrderByCreatedAtDesc(Long authorId);

  Optional<Post> findByIdAndAuthorEmail(Long postId, String email);
}
