package com.payroutex.persistence;

import com.payroutex.model.*;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

/** JPA entity for table payment_attempt; persistence layer only, mapped to API DTOs by the api package. */
@Entity
@Table(name = "payment_attempt")
public class PaymentAttempt {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) @Column(name = "attempt_id")
    public Long attemptId;

    @Column(name = "payment_id")
    public String paymentId;

    @Column(name = "attempt_no")
    public int attemptNo;

    @Column(name = "provider_id")
    public String providerId;

    @Enumerated(EnumType.STRING) @Column(name = "status")
    public AttemptStatus status;

    @Column(name = "latency_ms")
    public int latencyMs;

    @Column(name = "error_code")
    public String errorCode;

    @Column(name = "started_at")
    public Instant startedAt;

}
