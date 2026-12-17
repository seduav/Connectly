package com.connectly.mapper;

import com.connectly.dto.response.PostImageResponse;
import com.connectly.dto.response.PostResponse;
import com.connectly.entity.Post;
import com.connectly.entity.PostImage;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface PostMapper {

  @Mapping(target = "authorId", source = "author.id")
  @Mapping(target = "authorUsername", source = "author.username")
  @Mapping(
      target = "authorProfilePictureUrl",
      expression =
          "java(post.getAuthor() != null && post.getAuthor().getProfile() != null && post.getAuthor().getProfile().getProfilePicture() != null ? \"/api/users/\" + post.getAuthor().getId() + \"/profile/picture\" : null)")
  @Mapping(target = "images", source = "images")
  PostResponse toPostResponse(Post post);

  @Mapping(target = "id", source = "image.id")
  @Mapping(
      target = "imageUrl",
      expression = "java(\"/api/images/\" + postImage.getImage().getId())")
  @Mapping(target = "displayOrder", source = "displayOrder")
  PostImageResponse toPostImageResponse(PostImage postImage);
}
