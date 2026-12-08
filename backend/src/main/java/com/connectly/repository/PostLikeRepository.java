package com.connectly.repository;

import com.connectly.entity.PostLike;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PostLikeRepository extends JpaRepository<PostLike, Long> {

  boolean existsByUserId(Long userId);

  Optional<PostLike> findByUserIdAndPostId(Long userId, Long postId);

  boolean existsByUserIdAndPostId(Long userId, Long postId);

  long countByPostId(Long postId);

  void deleteByPostId(Long postId);
}
