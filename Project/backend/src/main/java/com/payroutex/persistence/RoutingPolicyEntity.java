package com.payroutex.persistence;

import com.payroutex.model.*;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

/** JPA entity for table routing_policy; persistence layer only, mapped to API DTOs by the api package. */
@Entity
@Table(name = "routing_policy")
public class RoutingPolicyEntity {
    @Id @Column(name = "id")
    public int id;

    @Column(name = "w_success")
    public double wSuccess;

    @Column(name = "w_latency")
    public double wLatency;

    @Column(name = "w_health")
    public double wHealth;

    @Column(name = "w_load")
    public double wLoad;

    @Column(name = "degraded_penalty")
    public double degradedPenalty;

    @Column(name = "updated_at")
    public Instant updatedAt;

}
