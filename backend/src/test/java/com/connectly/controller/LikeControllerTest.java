package com.connectly.controller;

import com.connectly.entity.Post;
import com.connectly.entity.User;
import com.connectly.enums.Role;
import com.connectly.repository.PostLikeRepository;
import com.connectly.repository.PostRepository;
import com.connectly.repository.UserRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class LikeControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PostRepository postRepository;

    @Autowired
    private PostLikeRepository postLikeRepository;

    private User author;
    private User anotherUser;
    private User reader;

    private Post post;

    private String authorEmail;
    private String anotherUserEmail;
    private String readerEmail;

    @BeforeEach
    void setUp() {

        String uniqueId = UUID.randomUUID()
                .toString()
                .replace("-", "");

        authorEmail = "likeauthor_" + uniqueId + "@example.com";
        anotherUserEmail = "anotherlikeuser_" + uniqueId + "@example.com";
        readerEmail = "likereader_" + uniqueId + "@example.com";

        author = createUser(
                "likeauthor" + uniqueId,
                authorEmail,
                Role.OPERATOR
        );

        anotherUser = createUser(
                "anotheruser" + uniqueId,
                anotherUserEmail,
                Role.OPERATOR
        );

        reader = createUser(
                "reader" + uniqueId,
                readerEmail,
                Role.READER
        );

        post = createPost(
                author,
                "Post for like testing"
        );
    }

    private User createUser(
            String username,
            String email,
            Role role
    ) {

        User user = new User();

        user.setUsername(username);
        user.setEmail(email);
        user.setPassword("encodedPassword");
        user.setRole(role);
        user.setEnabled(true);

        return userRepository.save(user);
    }

    private Post createPost(User postAuthor, String content) {

        Post newPost = new Post();

        newPost.setContent(content);
        newPost.setAuthor(postAuthor);

        return postRepository.save(newPost);
    }

    private RequestPostProcessor authenticatedAs(
            String email,
            String role
    ) {

        return jwt()
                .jwt(jwt -> jwt.subject(email))
                .authorities(
                        new SimpleGrantedAuthority("ROLE_" + role)
                );
    }

    private RequestPostProcessor authenticatedAsOperator(String email) {

        return authenticatedAs(email, "OPERATOR");
    }

    private RequestPostProcessor authenticatedAsReader(String email) {

        return authenticatedAs(email, "READER");
    }

    @Test
    void toggleLike_shouldReturnLikedWhenPostIsNotAlreadyLiked()
            throws Exception {

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                                .with(authenticatedAsOperator(anotherUserEmail))
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.postId").value(post.getId()))
                .andExpect(jsonPath("$.liked").value(true))
                .andExpect(jsonPath("$.likesCount").value(1));

        assertEquals(
                1,
                postLikeRepository.countByPostId(post.getId())
        );
    }

    @Test
    void toggleLike_shouldRemoveLikeWhenPostIsAlreadyLiked()
            throws Exception {

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                                .with(authenticatedAsOperator(anotherUserEmail))
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.liked").value(true));

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                                .with(authenticatedAsOperator(anotherUserEmail))
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.postId").value(post.getId()))
                .andExpect(jsonPath("$.liked").value(false))
                .andExpect(jsonPath("$.likesCount").value(0));

        assertEquals(
                0,
                postLikeRepository.countByPostId(post.getId())
        );
    }

    @Test
    void toggleLike_shouldKeepOtherUsersLike()
            throws Exception {

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                                .with(authenticatedAsOperator(authorEmail))
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.likesCount").value(1));

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                                .with(authenticatedAsOperator(anotherUserEmail))
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.likesCount").value(2));

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                                .with(authenticatedAsOperator(anotherUserEmail))
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.liked").value(false))
                .andExpect(jsonPath("$.likesCount").value(1));

        assertEquals(
                1,
                postLikeRepository.countByPostId(post.getId())
        );
    }

    @Test
    void toggleLike_shouldAllowPostAuthorToLikeOwnPost()
            throws Exception {

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                                .with(authenticatedAsOperator(authorEmail))
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.liked").value(true))
                .andExpect(jsonPath("$.likesCount").value(1));
    }

    @Test
    void toggleLike_shouldReturnCorrectCountAfterMultipleUsersLikePost()
            throws Exception {

        User thirdUser = createUser(
                "thirduser" + UUID.randomUUID().toString().replace("-", ""),
                "third_" + UUID.randomUUID().toString().replace("-", "")
                        + "@example.com",
                Role.OPERATOR
        );

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                                .with(authenticatedAsOperator(authorEmail))
                )
                .andExpect(status().isOk());

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                                .with(authenticatedAsOperator(anotherUserEmail))
                )
                .andExpect(status().isOk());

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                                .with(authenticatedAsOperator(
                                        thirdUser.getEmail()
                                ))
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.likesCount").value(3));
    }

    @Test
    void getLikesCount_shouldReturnZeroWhenPostHasNoLikes()
            throws Exception {

        mockMvc.perform(
                        get("/api/posts/{postId}/likes/count", post.getId())
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.postId").value(post.getId()))
                .andExpect(jsonPath("$.likesCount").value(0));
    }

    @Test
    void getLikesCount_shouldReturnCorrectCount()
            throws Exception {

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                                .with(authenticatedAsOperator(authorEmail))
                )
                .andExpect(status().isOk());

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                                .with(authenticatedAsOperator(anotherUserEmail))
                )
                .andExpect(status().isOk());

        mockMvc.perform(
                        get("/api/posts/{postId}/likes/count", post.getId())
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.postId").value(post.getId()))
                .andExpect(jsonPath("$.likesCount").value(2));
    }

    @Test
    void getLikesCount_shouldDecreaseAfterUnlike()
            throws Exception {

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                                .with(authenticatedAsOperator(authorEmail))
                )
                .andExpect(status().isOk());

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                                .with(authenticatedAsOperator(authorEmail))
                )
                .andExpect(status().isOk());

        mockMvc.perform(
                        get("/api/posts/{postId}/likes/count", post.getId())
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.likesCount").value(0));
    }

    @Test
    void getLikesCount_shouldReturnNotFoundWhenPostDoesNotExist()
            throws Exception {

        mockMvc.perform(
                        get("/api/posts/{postId}/likes/count", 999999L)
                )
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void hasUserLikedPost_shouldReturnTrueWhenUserLikedPost()
            throws Exception {

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                                .with(authenticatedAsOperator(anotherUserEmail))
                )
                .andExpect(status().isOk());

        mockMvc.perform(
                        get("/api/posts/{postId}/likes/me", post.getId())
                                .with(authenticatedAsOperator(anotherUserEmail))
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.liked").value(true));
    }

    @Test
    void hasUserLikedPost_shouldReturnFalseWhenUserHasNotLikedPost()
            throws Exception {

        mockMvc.perform(
                        get("/api/posts/{postId}/likes/me", post.getId())
                                .with(authenticatedAsOperator(anotherUserEmail))
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.liked").value(false));
    }

    @Test
    void hasUserLikedPost_shouldReturnFalseAfterUnlike()
            throws Exception {

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                                .with(authenticatedAsOperator(anotherUserEmail))
                )
                .andExpect(status().isOk());

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                                .with(authenticatedAsOperator(anotherUserEmail))
                )
                .andExpect(status().isOk());

        mockMvc.perform(
                        get("/api/posts/{postId}/likes/me", post.getId())
                                .with(authenticatedAsOperator(anotherUserEmail))
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.liked").value(false));
    }

    @Test
    void hasUserLikedPost_shouldReturnNotFoundWhenPostDoesNotExist()
            throws Exception {

        mockMvc.perform(
                        get("/api/posts/{postId}/likes/me", 999999L)
                                .with(authenticatedAsOperator(anotherUserEmail))
                )
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void toggleLike_shouldRejectUnauthenticatedRequest()
            throws Exception {

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                )
                .andExpect(status().isUnauthorized());
    }

    @Test
    void getLikesCount_shouldAllowUnauthenticatedRequest()
            throws Exception {

        mockMvc.perform(
                        get("/api/posts/{postId}/likes/count", post.getId())
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.likesCount").value(0));
    }

    @Test
    void hasUserLikedPost_shouldRejectUnauthenticatedRequest()
            throws Exception {

        mockMvc.perform(
                        get("/api/posts/{postId}/likes/me", post.getId())
                )
                .andExpect(status().isUnauthorized());
    }

    @Test
    void toggleLike_shouldRejectReaderRole()
            throws Exception {

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                                .with(authenticatedAsReader(readerEmail))
                )
                .andExpect(status().isForbidden());
    }

    @Test
    void hasUserLikedPost_shouldRejectReaderRole()
            throws Exception {

        mockMvc.perform(
                        get("/api/posts/{postId}/likes/me", post.getId())
                                .with(authenticatedAsReader(readerEmail))
                )
                .andExpect(status().isForbidden());
    }

    @Test
    void toggleLike_shouldNotCreateLikeWhenReaderIsForbidden()
            throws Exception {

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                                .with(authenticatedAsReader(readerEmail))
                )
                .andExpect(status().isForbidden());

        assertEquals(
                0,
                postLikeRepository.countByPostId(post.getId())
        );
    }

    @Test
    void toggleLike_shouldAllowAdminRole()
            throws Exception {

        User admin = createUser(
                "admin" + UUID.randomUUID().toString().replace("-", ""),
                "admin_" + UUID.randomUUID().toString().replace("-", "")
                        + "@example.com",
                Role.ADMIN
        );

        mockMvc.perform(
                        post("/api/posts/{postId}/likes", post.getId())
                                .with(authenticatedAs(
                                        admin.getEmail(),
                                        "ADMIN"
                                ))
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.liked").value(true));
    }

}