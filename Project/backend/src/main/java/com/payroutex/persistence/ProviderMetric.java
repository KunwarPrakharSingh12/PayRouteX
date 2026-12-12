package com.payroutex.persistence;

import com.payroutex.model.*;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

/** JPA entity for table provider_metric; persistence layer only, mapped to API DTOs by the api package. */
@Entity
@Table(name = "provider_metric")
public class ProviderMetric {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) @Column(name = "id")
    public Long id;

    @Column(name = "provider_id")
    public String providerId;

    @Column(name = "bucket_start")
    public Instant bucketStart;

    @Column(name = "requests")
    public int requests;

    @Column(name = "successes")
    public int successes;

    @Column(name = "failures")
    public int failures;

    @Column(name = "timeouts")
    public int timeouts;

    @Column(name = "avg_latency")
    public double avgLatency;

    @Column(name = "p95_latency")
    public double p95Latency;

    @Column(name = "traffic_share")
    public double trafficShare;

}
