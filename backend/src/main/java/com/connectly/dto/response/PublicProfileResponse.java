package com.connectly.dto.response;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PublicProfileResponse {

    private Long userId;

    private String username;

    private ProfileResponse profile;
}