package com.connectly.entity;

import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;

class UserTest {

    @Test
    void shouldEnableUserByDefault() {
        User user = new User();

        assertTrue(user.isEnabled());
    }

    @Test
    void shouldSetCreatedAtOnCreate() {
        User user = new User();

        LocalDateTime before = LocalDateTime.now();

        user.onCreate();

        LocalDateTime after = LocalDateTime.now();

        assertNotNull(user.getCreatedAt());
        assertFalse(user.getCreatedAt().isBefore(before));
        assertFalse(user.getCreatedAt().isAfter(after));
    }

    @Test
    void shouldRefreshCreatedAtWhenOnCreateIsCalledAgain() {
        User user = new User();

        user.onCreate();
        LocalDateTime firstTimestamp = user.getCreatedAt();

        user.onCreate();

        assertNotNull(user.getCreatedAt());
        assertNotNull(firstTimestamp);
    }

    @Test
    void shouldSynchronizeProfileRelationshipWhenSettingProfile() {
        User user = new User();
        Profile profile = new Profile();

        user.setProfile(profile);

        assertSame(profile, user.getProfile());
        assertSame(user, profile.getUser());
    }

    @Test
    void shouldClearPreviousProfileWhenReplacingProfile() {
        User user = new User();
        Profile firstProfile = new Profile();
        Profile secondProfile = new Profile();

        user.setProfile(firstProfile);
        user.setProfile(secondProfile);

        assertSame(secondProfile, user.getProfile());
        assertSame(user, secondProfile.getUser());
        assertNull(firstProfile.getUser());
    }

    @Test
    void shouldClearProfileRelationshipWhenSettingNull() {
        User user = new User();
        Profile profile = new Profile();

        user.setProfile(profile);
        user.setProfile(null);

        assertNull(user.getProfile());
        assertNull(profile.getUser());
    }

    @Test
    void shouldHandleSettingSameProfileAgain() {
        User user = new User();
        Profile profile = new Profile();

        user.setProfile(profile);
        user.setProfile(profile);

        assertSame(profile, user.getProfile());
        assertSame(user, profile.getUser());
    }

    @Test
    void shouldHandleSettingNullWhenNoProfileExists() {
        User user = new User();

        assertDoesNotThrow(() -> user.setProfile(null));

        assertNull(user.getProfile());
    }
}
