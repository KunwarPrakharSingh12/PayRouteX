package com.payroutex.persistence;

import com.payroutex.model.*;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

/** JPA entity for table payment; persistence layer only, mapped to API DTOs by the api package. */
@Entity
@Table(name = "payment")
public class Payment {
    @Id @Column(name = "payment_id")
    public String paymentId;

    @Column(name = "merchant_id")
    public String merchantId;

    @Column(name = "idempotency_key")
    public String idempotencyKey;

    @Column(name = "request_hash")
    public String requestHash;

    @Column(name = "amount")
    public BigDecimal amount;

    @Enumerated(EnumType.STRING) @Column(name = "currency")
    public Currency currency;

    @Enumerated(EnumType.STRING) @Column(name = "method")
    public PaymentMethod method;

    @Enumerated(EnumType.STRING) @Column(name = "status")
    public PaymentStatus status;

    @Column(name = "final_provider_id")
    public String finalProviderId;

    @Column(name = "latency_ms")
    public int latencyMs;

    @Column(name = "attempts")
    public int attempts;

    @Column(name = "created_at")
    public Instant createdAt;

    @Column(name = "completed_at")
    public Instant completedAt;

}
