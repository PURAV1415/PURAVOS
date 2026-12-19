package com.purav.portfolio.dto;

/**
 * Safe representation of the authenticated administrator. Never contains the password hash.
 */
public record AdminUserDto(
        Long id,
        String username,
        String role
) {
}
