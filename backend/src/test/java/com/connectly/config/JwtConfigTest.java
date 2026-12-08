package com.connectly.config;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import javax.crypto.SecretKey;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.*;

class JwtConfigTest {

    private JwtConfig jwtConfig;

    @BeforeEach
    void setUp() {
        jwtConfig = new JwtConfig();
    }

    @Test
    void jwtSecretKey_shouldCreateValidSecretKey() {

        byte[] keyBytes = new byte[32];

        String secret = Base64.getEncoder()
                .encodeToString(keyBytes);

        SecretKey key = jwtConfig.jwtSecretKey(secret);

        assertNotNull(key);
        assertEquals("HmacSHA256", key.getAlgorithm());
    }

    @Test
    void jwtSecretKey_shouldRejectInvalidBase64() {

        assertThrows(
                IllegalArgumentException.class,
                () -> jwtConfig.jwtSecretKey("invalid-base64!")
        );
    }

    @Test
    void jwtSecretKey_shouldRejectShortSecret() {

        String secret = Base64.getEncoder()
                .encodeToString(new byte[16]);

        assertThrows(
                IllegalArgumentException.class,
                () -> jwtConfig.jwtSecretKey(secret)
        );
    }

    @Test
    void jwtEncoder_shouldCreateEncoder() {

        SecretKey key = jwtConfig.jwtSecretKey(
                Base64.getEncoder().encodeToString(
                        new byte[32]
                )
        );

        assertNotNull(jwtConfig.jwtEncoder(key));
    }

    @Test
    void jwtDecoder_shouldCreateDecoder() {

        SecretKey key = jwtConfig.jwtSecretKey(
                Base64.getEncoder().encodeToString(
                        new byte[32]
                )
        );

        assertNotNull(jwtConfig.jwtDecoder(key));
    }
}
