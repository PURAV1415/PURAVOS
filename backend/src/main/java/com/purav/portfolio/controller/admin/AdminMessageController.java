package com.purav.portfolio.controller.admin;

import com.purav.portfolio.config.OpenApiConfig;
import com.purav.portfolio.dto.ContactMessageDto;
import com.purav.portfolio.dto.PageResponse;
import com.purav.portfolio.service.ContactService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/messages")
@Tag(name = "Admin – Contact Messages")
@SecurityRequirement(name = OpenApiConfig.SESSION_SCHEME)
@SecurityRequirement(name = OpenApiConfig.CSRF_SCHEME)
public class AdminMessageController {

    private final ContactService contactService;

    public AdminMessageController(ContactService contactService) {
        this.contactService = contactService;
    }

    @GetMapping
    @Operation(summary = "List contact messages (paginated, newest first)",
            description = "filter: all (default), unread or read")
    public PageResponse<ContactMessageDto> list(@RequestParam(defaultValue = "all") String filter,
                                                @RequestParam(defaultValue = "0") int page,
                                                @RequestParam(defaultValue = "10") int size) {
        return contactService.getMessages(filter, page, size);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a single contact message")
    public ContactMessageDto get(@PathVariable Long id) {
        return contactService.getMessage(id);
    }

    @PatchMapping("/{id}/read")
    @Operation(summary = "Mark a contact message as read")
    public ContactMessageDto markRead(@PathVariable Long id) {
        return contactService.markAsRead(id);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a contact message")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        contactService.deleteMessage(id);
        return ResponseEntity.noContent().build();
    }
}
