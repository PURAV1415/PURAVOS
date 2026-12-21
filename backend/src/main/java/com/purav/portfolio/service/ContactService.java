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
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class ContactService {

    private final ContactMessageRepository contactMessageRepository;
    private final ContactMessageMapper contactMessageMapper;

    /** Simple in-memory sliding-window rate limiter, keyed by client address. */
    private final ConcurrentHashMap<String, Deque<Long>> attempts = new ConcurrentHashMap<>();
    private final int maxRequests;
    private final long windowMillis;

    public ContactService(ContactMessageRepository contactMessageRepository,
                          ContactMessageMapper contactMessageMapper,
                          @Value("${app.contact.rate-limit.max-requests:5}") int maxRequests,
                          @Value("${app.contact.rate-limit.window-seconds:600}") long windowSeconds) {
        this.contactMessageRepository = contactMessageRepository;
        this.contactMessageMapper = contactMessageMapper;
        this.maxRequests = maxRequests;
        this.windowMillis = windowSeconds * 1000L;
    }

    @Transactional
    public void submitMessage(ContactRequest request, String clientKey) {
        checkRateLimit(clientKey == null || clientKey.isBlank() ? "unknown" : clientKey);

        ContactMessage message = new ContactMessage(
                sanitizeSingleLine(request.name(), 100),
                sanitizeSingleLine(request.email(), 160),
                sanitizeSingleLine(request.subject(), 150),
                sanitizeMultiLine(request.message(), 3000)
        );
        contactMessageRepository.save(message);
    }

    @Transactional(readOnly = true)
    public PageResponse<ContactMessageDto> getMessages(String filter, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        PageRequest pageable = PageRequest.of(safePage, safeSize);
        String normalized = filter == null ? "all" : filter.trim().toLowerCase();
        Page<ContactMessage> result = switch (normalized) {
            case "all" -> contactMessageRepository.findAllByOrderByCreatedAtDesc(pageable);
            case "unread" -> contactMessageRepository.findByReadFalseOrderByCreatedAtDesc(pageable);
            case "read" -> contactMessageRepository.findByReadTrueOrderByCreatedAtDesc(pageable);
            default -> throw new BadRequestException("Invalid filter. Allowed values: all, unread, read.");
        };
        return PageResponse.from(result, contactMessageMapper::toDto);
    }

    @Transactional(readOnly = true)
    public ContactMessageDto getMessage(Long id) {
        return contactMessageMapper.toDto(findMessage(id));
    }

    @Transactional
    public ContactMessageDto markAsRead(Long id) {
        ContactMessage message = findMessage(id);
        if (!message.isRead()) {
            message.setRead(true);
            contactMessageRepository.saveAndFlush(message);
        }
        return contactMessageMapper.toDto(message);
    }

    @Transactional
    public void deleteMessage(Long id) {
        ContactMessage message = findMessage(id);
        contactMessageRepository.delete(message);
    }

    public long countUnread() {
        return contactMessageRepository.countByReadFalse();
    }

    private ContactMessage findMessage(Long id) {
        return contactMessageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Contact message", id));
    }

    private void checkRateLimit(String key) {
        long now = System.currentTimeMillis();
        Deque<Long> timestamps = attempts.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && now - timestamps.peekFirst() > windowMillis) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= maxRequests) {
                long retryAfterSeconds = Math.max(1L,
                        (timestamps.peekFirst() + windowMillis - now + 999L) / 1000L);
                throw new RateLimitExceededException(
                        "Too many messages sent from this address. Please try again later.", retryAfterSeconds);
            }
            timestamps.addLast(now);
        }
        // Opportunistically drop stale buckets so the map cannot grow without bound.
        if (attempts.size() > 10_000) {
            attempts.entrySet().removeIf(entry -> {
                Deque<Long> values = entry.getValue();
                synchronized (values) {
                    Long newest = values.peekLast();
                    return newest == null || now - newest > windowMillis;
                }
            });
        }
    }

    /** Strips control characters and trims. HTML is escaped at render time by the React clients. */
    private String sanitizeSingleLine(String value, int maxLength) {
        if (value == null) {
            return "";
        }
        String cleaned = value.replaceAll("[\\p{Cntrl}&&[^\\t]]", " ").replaceAll("\\s+", " ").trim();
        return truncate(cleaned, maxLength);
    }

    private String sanitizeMultiLine(String value, int maxLength) {
        if (value == null) {
            return "";
        }
        String cleaned = value.replace("\r\n", "\n").replace('\r', '\n');
        cleaned = cleaned.replaceAll("[\\p{Cntrl}&&[^\\n\\t]]", "").trim();
        return truncate(cleaned, maxLength);
    }

    private String truncate(String value, int maxLength) {
        return value.length() <= maxLength ? value : value.substring(0, maxLength);
    }
}
