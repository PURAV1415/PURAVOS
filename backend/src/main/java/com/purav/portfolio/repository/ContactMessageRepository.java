package com.purav.portfolio.repository;

import com.purav.portfolio.entity.ContactMessage;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ContactMessageRepository extends JpaRepository<ContactMessage, Long> {

    Page<ContactMessage> findAllByOrderByCreatedAtDesc(Pageable pageable);

    Page<ContactMessage> findByReadFalseOrderByCreatedAtDesc(Pageable pageable);

    Page<ContactMessage> findByReadTrueOrderByCreatedAtDesc(Pageable pageable);

    long countByReadFalse();
}
