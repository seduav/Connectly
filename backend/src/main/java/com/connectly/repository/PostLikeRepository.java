package com.connectly.repository;

import com.connectly.entity.PostLike;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PostLikeRepository extends JpaRepository<PostLike, Long> {

    boolean existsByUserId(Long userId);

    Optional<PostLike> findByUserIdAndPostId(
            Long userId,
            Long postId
    );

    boolean existsByUserIdAndPostId(
            Long userId,
            Long postId
    );

    long countByPostId(Long postId);

    void deleteByPostId(Long postId);
}