package com.purav.portfolio.mapper;

import com.purav.portfolio.dto.ContactMessageDto;
import com.purav.portfolio.entity.ContactMessage;
import org.springframework.stereotype.Component;

@Component
public class ContactMessageMapper {

    public ContactMessageDto toDto(ContactMessage message) {
        return new ContactMessageDto(
                message.getId(),
                message.getName(),
                message.getEmail(),
                message.getSubject(),
                message.getMessage(),
                message.getCreatedAt(),
                message.isRead()
        );
    }
}
