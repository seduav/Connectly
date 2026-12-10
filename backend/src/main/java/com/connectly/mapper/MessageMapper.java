package com.connectly.mapper;

import com.connectly.dto.response.MessageResponse;
import com.connectly.entity.Message;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface MessageMapper {

  @Mapping(target = "conversationId", source = "conversation.id")
  @Mapping(target = "senderId", source = "sender.id")
  @Mapping(target = "senderUsername", source = "sender.username")
  @Mapping(target = "read", source = "read")
  MessageResponse toMessageResponse(Message message);
}
