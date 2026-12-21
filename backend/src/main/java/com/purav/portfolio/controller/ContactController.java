package com.purav.portfolio.controller;

import com.purav.portfolio.dto.ContactRequest;
import com.purav.portfolio.dto.MessageResponse;
import com.purav.portfolio.security.ClientIpResolver;
import com.purav.portfolio.service.ContactService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/contact")
@Tag(name = "Contact", description = "Public contact form submissions")
public class ContactController {

    private final ContactService contactService;
    private final ClientIpResolver clientIpResolver;

    public ContactController(ContactService contactService, ClientIpResolver clientIpResolver) {
        this.contactService = contactService;
        this.clientIpResolver = clientIpResolver;
    }

    @PostMapping
    @Operation(summary = "Submit a contact message (rate limited per client address)")
    public ResponseEntity<MessageResponse> submit(@Valid @RequestBody ContactRequest request,
                                                 HttpServletRequest httpRequest) {
        contactService.submitMessage(request, clientIpResolver.resolve(httpRequest));
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new MessageResponse("Thanks! Your message has been sent."));
    }
}
