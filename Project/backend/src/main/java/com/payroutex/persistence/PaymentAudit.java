package com.payroutex.persistence;

import com.payroutex.model.*;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

/** JPA entity for table payment_audit; persistence layer only, mapped to API DTOs by the api package. */
@Entity
@Table(name = "payment_audit")
public class PaymentAudit {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) @Column(name = "id")
    public Long id;

    @Column(name = "payment_id")
    public String paymentId;

    @Column(name = "at")
    public Instant at;

    @Column(name = "actor")
    public String actor;

    @Column(name = "action")
    public String action;

}
