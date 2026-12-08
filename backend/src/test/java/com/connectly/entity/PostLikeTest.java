package com.connectly.entity;

import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;

class PostLikeTest {

    @Test
    void shouldInitializeCreatedAtOnCreate() {
        PostLike postLike = new PostLike();

        LocalDateTime before = LocalDateTime.now();

        postLike.onCreate();

        LocalDateTime after = LocalDateTime.now();

        assertNotNull(postLike.getCreatedAt());
        assertFalse(postLike.getCreatedAt().isBefore(before));
        assertFalse(postLike.getCreatedAt().isAfter(after));
    }

    @Test
    void shouldAllowSettingUser() {
        PostLike postLike = new PostLike();
        User user = new User();

        postLike.setUser(user);

        assertSame(user, postLike.getUser());
    }

    @Test
    void shouldAllowSettingPost() {
        PostLike postLike = new PostLike();
        Post post = new Post();

        postLike.setPost(post);

        assertSame(post, postLike.getPost());
    }

    @Test
    void shouldAllowNullUser() {
        PostLike postLike = new PostLike();

        postLike.setUser(null);

        assertNull(postLike.getUser());
    }

    @Test
    void shouldAllowNullPost() {
        PostLike postLike = new PostLike();

        postLike.setPost(null);

        assertNull(postLike.getPost());
    }

    @Test
    void shouldCreatePostLikeWithNullFieldsByDefault() {
        PostLike postLike = new PostLike();

        assertNull(postLike.getId());
        assertNull(postLike.getUser());
        assertNull(postLike.getPost());
        assertNull(postLike.getCreatedAt());
    }
}
