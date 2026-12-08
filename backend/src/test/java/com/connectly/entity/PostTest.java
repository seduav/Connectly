package com.connectly.entity;

import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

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
}
