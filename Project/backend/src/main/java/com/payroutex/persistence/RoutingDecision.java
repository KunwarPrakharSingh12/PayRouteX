package com.payroutex.persistence;

import com.payroutex.model.*;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

/** JPA entity for table routing_decision; persistence layer only, mapped to API DTOs by the api package. */
@Entity
@Table(name = "routing_decision")
public class RoutingDecision {
    @Id @Column(name = "decision_id")
    public String decisionId;

    @Column(name = "payment_id")
    public String paymentId;

    @Column(name = "attempt_no")
    public int attemptNo;

    @Column(name = "provider_id")
    public String providerId;

    @Column(name = "score")
    public double score;

    @Column(name = "reason")
    public String reason;

    @Column(name = "components")
    public String components;

    @Column(name = "weights")
    public String weights;

    @Column(name = "created_at")
    public Instant createdAt;

}
