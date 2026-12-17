package com.connectly.mapper;

import com.connectly.dto.response.*;
import com.connectly.entity.Profile;
import com.connectly.entity.User;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface UserMapper {

  @Mapping(
      target = "profilePictureAvailable",
      expression = "java(profile.getProfilePicture() != null)")
  @Mapping(
      target = "profilePictureUrl",
      expression =
          "java(profile.getProfilePicture() != null ? \"/api/users/\" + profile.getUser().getId() + \"/profile/picture\" : null)")
  ProfileResponse toProfileResponse(Profile profile);

  UserResponse toUserResponse(User user);

  @Mapping(target = "message", constant = "Registration successful")
  RegistrationResponse toRegistrationResponse(User user);

  @Mapping(target = "firstName", source = "profile.firstName")
  @Mapping(target = "lastName", source = "profile.lastName")
  @Mapping(target = "bio", source = "profile.bio")
  @Mapping(target = "dateOfBirth", source = "profile.dateOfBirth")
  @Mapping(
      target = "profilePictureUrl",
      expression =
          "java(user.getProfile() != null && user.getProfile().getProfilePicture() != null ? \"/api/users/\" + user.getId() + \"/profile/picture\" : null)")
  CurrentUserResponse toCurrentUserResponse(User user);

  @Mapping(target = "firstName", source = "profile.firstName")
  @Mapping(target = "lastName", source = "profile.lastName")
  @Mapping(
      target = "profilePictureUrl",
      expression =
          "java(user.getProfile() != null && user.getProfile().getProfilePicture() != null ? \"/api/users/\" + user.getId() + \"/profile/picture\" : null)")
  UserSuggestionResponse toUserSuggestionResponse(User user);
}
