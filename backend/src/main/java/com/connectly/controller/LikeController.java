package com.connectly.controller;

import com.connectly.dto.response.LikeResponse;
import com.connectly.service.LikeService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/posts/{postId}/likes")
@RequiredArgsConstructor
public class LikeController {

    private final LikeService likeService;

    // Authenticated users can like or unlike posts
    @PostMapping
    @PreAuthorize("hasAnyRole('OPERATOR', 'ADMIN')")
    public ResponseEntity<LikeResponse> toggleLike(
            @PathVariable Long postId,
            @AuthenticationPrincipal Jwt jwt
    ) {

        return ResponseEntity.ok(
                likeService.toggleLike(
                        postId,
                        jwt.getSubject()
                )
        );
    }

    // Anyone can view the number of likes
    @GetMapping("/count")
    public ResponseEntity<Map<String, Long>> getLikesCount(
            @PathVariable Long postId
    ) {

        long count = likeService.getLikesCount(postId);

        return ResponseEntity.ok(
                Map.of(
                        "postId", postId,
                        "likesCount", count
                )
        );
    }

    // Only authenticated users can check their own like status
    @GetMapping("/me")
    @PreAuthorize("hasAnyRole('OPERATOR', 'ADMIN')")
    public ResponseEntity<Map<String, Boolean>> hasUserLikedPost(
            @PathVariable Long postId,
            @AuthenticationPrincipal Jwt jwt
    ) {

        boolean liked = likeService.hasUserLikedPost(
                postId,
                jwt.getSubject()
        );

        return ResponseEntity.ok(
                Map.of("liked", liked)
        );
    }
}
