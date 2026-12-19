package com.purav.portfolio.service;

import com.purav.portfolio.dto.ContactMessageDto;
import com.purav.portfolio.dto.ContactRequest;
import com.purav.portfolio.dto.PageResponse;
import com.purav.portfolio.entity.ContactMessage;
import com.purav.portfolio.exception.BadRequestException;
import com.purav.portfolio.exception.RateLimitExceededException;
import com.purav.portfolio.exception.ResourceNotFoundException;
import com.purav.portfolio.mapper.ContactMessageMapper;
import com.purav.portfolio.repository.ContactMessageRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ContactServiceTest {

    @Mock
    private ContactMessageRepository contactMessageRepository;

    private final ContactMessageMapper mapper = new ContactMessageMapper();

    private ContactService contactService;

    @BeforeEach
    void setUp() {
        contactService = new ContactService(contactMessageRepository, mapper, 2, 600);
    }

    private ContactRequest request() {
        return new ContactRequest("  Ada\u0000 Lovelace  ", " ada@example.com ",
                " Hello\u0007 there ", "  Line one\r\nLine two\u0000 with a message.  ");
    }

    private ContactMessage message(long id, boolean read) {
        ContactMessage message = new ContactMessage("Ada", "ada@example.com", "Subject", "A long enough message body.");
        ReflectionTestUtils.setField(message, "id", id);
        ReflectionTestUtils.setField(message, "createdAt", Instant.parse("2026-01-01T10:00:00Z"));
        message.setRead(read);
        return message;
    }

    @Test
    void submitMessageSanitizesInputAndStoresUnreadMessage() {
        contactService.submitMessage(request(), "10.0.0.1");

        ArgumentCaptor<ContactMessage> captor = ArgumentCaptor.forClass(ContactMessage.class);
        verify(contactMessageRepository).save(captor.capture());
        ContactMessage saved = captor.getValue();
        assertThat(saved.getName()).isEqualTo("Ada Lovelace");
        assertThat(saved.getEmail()).isEqualTo("ada@example.com");
        assertThat(saved.getSubject()).isEqualTo("Hello there");
        assertThat(saved.getMessage()).isEqualTo("Line one\nLine two with a message.");
        assertThat(saved.isRead()).isFalse();
    }

    @Test
    void submitMessageIsRateLimitedPerClientAddress() {
        contactService.submitMessage(request(), "10.0.0.1");
        contactService.submitMessage(request(), "10.0.0.1");

        assertThatThrownBy(() -> contactService.submitMessage(request(), "10.0.0.1"))
                .isInstanceOf(RateLimitExceededException.class);

        // A different client address is unaffected.
        contactService.submitMessage(request(), "10.0.0.2");
        verify(contactMessageRepository, times(3)).save(any(ContactMessage.class));
    }

    @Test
    void getMessagesRejectsUnknownFilter() {
        assertThatThrownBy(() -> contactService.getMessages("spam", 0, 10))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Invalid filter");
    }

    @Test
    void getMessagesClampsPaginationAndMapsContent() {
        ContactMessage stored = message(1, false);
        when(contactMessageRepository.findByReadFalseOrderByCreatedAtDesc(any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(stored), PageRequest.of(0, 100), 1));

        PageResponse<ContactMessageDto> page = contactService.getMessages("UNREAD", -3, 500);

        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(contactMessageRepository).findByReadFalseOrderByCreatedAtDesc(pageableCaptor.capture());
        assertThat(pageableCaptor.getValue().getPageNumber()).isZero();
        assertThat(pageableCaptor.getValue().getPageSize()).isEqualTo(100);
        assertThat(page.content()).hasSize(1);
        assertThat(page.content().get(0).id()).isEqualTo(1L);
        assertThat(page.content().get(0).read()).isFalse();
        assertThat(page.totalElements()).isEqualTo(1);
    }

    @Test
    void markAsReadUpdatesUnreadMessage() {
        ContactMessage stored = message(7, false);
        when(contactMessageRepository.findById(7L)).thenReturn(Optional.of(stored));
        when(contactMessageRepository.saveAndFlush(stored)).thenReturn(stored);

        ContactMessageDto dto = contactService.markAsRead(7L);

        assertThat(dto.read()).isTrue();
        verify(contactMessageRepository).saveAndFlush(stored);
    }

    @Test
    void markAsReadIsIdempotentForAlreadyReadMessage() {
        ContactMessage stored = message(8, true);
        when(contactMessageRepository.findById(8L)).thenReturn(Optional.of(stored));

        ContactMessageDto dto = contactService.markAsRead(8L);

        assertThat(dto.read()).isTrue();
        verify(contactMessageRepository, never()).saveAndFlush(any());
    }

    @Test
    void getAndDeleteMissingMessageThrowNotFound() {
        when(contactMessageRepository.findById(404L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> contactService.getMessage(404L))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> contactService.markAsRead(404L))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> contactService.deleteMessage(404L))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(contactMessageRepository, never()).delete(any());
    }

    @Test
    void deleteMessageRemovesExistingMessage() {
        ContactMessage stored = message(9, true);
        when(contactMessageRepository.findById(9L)).thenReturn(Optional.of(stored));

        contactService.deleteMessage(9L);

        verify(contactMessageRepository).delete(stored);
    }
}
