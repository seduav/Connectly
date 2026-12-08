package com.connectly.entity;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class ProfileTest {

    @Test
    void shouldCreateProfileWithNullFieldsByDefault() {
        Profile profile = new Profile();

        assertNull(profile.getId());
        assertNull(profile.getFirstName());
        assertNull(profile.getLastName());
        assertNull(profile.getBio());
        assertNull(profile.getProfilePictureUrl());
        assertNull(profile.getDateOfBirth());
        assertNull(profile.getUser());
    }

    @Test
    void shouldAllowSettingUserRelationship() {
        Profile profile = new Profile();
        User user = new User();

        profile.setUser(user);

        assertSame(user, profile.getUser());
    }

    @Test
    void shouldAllowNullUserRelationship() {
        Profile profile = new Profile();

        assertDoesNotThrow(() -> profile.setUser(null));

        assertNull(profile.getUser());
    }
}
