package com.payroutex.routing;

import com.payroutex.persistence.Repos;
import com.payroutex.persistence.RoutingPolicyEntity;
import java.time.Instant;
import org.springframework.stereotype.Service;

/** Holds the active routing weights (persisted in PostgreSQL, cached in memory). */
@Service
public class RoutingPolicyService {
    private static final int POLICY_ID = 1;

    private final Repos.PolicyRepo repo;
    private volatile RoutingWeights current;

    public RoutingPolicyService(Repos.PolicyRepo repo) {
        this.repo = repo;
        this.current = repo.findById(POLICY_ID).map(RoutingPolicyService::toWeights).orElse(RoutingWeights.DEFAULT);
    }

    public RoutingWeights current() {
        return current;
    }

    public RoutingWeights update(RoutingWeights weights) {
        RoutingPolicyEntity e = repo.findById(POLICY_ID).orElseGet(RoutingPolicyEntity::new);
        e.id = POLICY_ID;
        e.wSuccess = weights.success();
        e.wLatency = weights.latency();
        e.wHealth = weights.health();
        e.wLoad = weights.load();
        e.degradedPenalty = weights.degradedPenalty();
        e.updatedAt = Instant.now();
        repo.save(e);
        current = weights;
        return weights;
    }

    private static RoutingWeights toWeights(RoutingPolicyEntity e) {
        return new RoutingWeights(e.wSuccess, e.wLatency, e.wHealth, e.wLoad, e.degradedPenalty);
    }
}
