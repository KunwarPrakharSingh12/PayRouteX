package com.payroutex.persistence;

import com.payroutex.model.AnomalyMetric;
import com.payroutex.model.AnomalyState;
import com.payroutex.model.AttemptStatus;
import com.payroutex.model.IncidentState;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

/** Spring Data repositories, grouped in one holder (nested repositories are enabled in PersistenceConfig). */
public final class Repos {
    private Repos() {}

    public interface MerchantRepo extends JpaRepository<Merchant, String> {
        Optional<Merchant> findByName(String name);
    }

    public interface ProviderRepo extends JpaRepository<ProviderEntity, String> {}

    public interface PaymentRepo extends JpaRepository<Payment, String>, JpaSpecificationExecutor<Payment> {
        Optional<Payment> findByMerchantIdAndIdempotencyKey(String merchantId, String idempotencyKey);

        List<Payment> findByCreatedAtAfter(Instant since);
    }

    public interface AttemptRepo extends JpaRepository<PaymentAttempt, Long> {
        List<PaymentAttempt> findByPaymentIdOrderByAttemptNo(String paymentId);

        List<PaymentAttempt> findByPaymentIdIn(Collection<String> paymentIds);

        List<PaymentAttempt> findByStartedAtAfter(Instant since);

        List<PaymentAttempt> findByProviderIdAndStatusNotOrderByStartedAtDesc(String providerId, AttemptStatus status, Pageable page);
    }

    public interface DecisionRepo extends JpaRepository<RoutingDecision, String> {
        List<RoutingDecision> findByPaymentIdOrderByAttemptNo(String paymentId);

        List<RoutingDecision> findByAttemptNoOrderByCreatedAtDesc(int attemptNo, Pageable page);
    }

    public interface MetricRepo extends JpaRepository<ProviderMetric, Long> {
        List<ProviderMetric> findByProviderIdAndBucketStartAfterOrderByBucketStart(String providerId, Instant since);
    }

    public interface TransitionRepo extends JpaRepository<HealthTransition, Long> {
        List<HealthTransition> findByProviderIdOrderByAtDesc(String providerId, Pageable page);
    }

    public interface IncidentRepo extends JpaRepository<Incident, String> {
        List<Incident> findByProviderIdAndStateNot(String providerId, IncidentState state);

        List<Incident> findByStateNot(IncidentState state);

        @Query(value = "select nextval('incident_seq')", nativeQuery = true)
        long nextSeq();
    }

    public interface IncidentEventRepo extends JpaRepository<IncidentEvent, Long> {
        List<IncidentEvent> findByIncidentIdOrderByAt(String incidentId);
    }

    public interface AnomalyRepo extends JpaRepository<Anomaly, String> {
        List<Anomaly> findByProviderIdAndMetricAndState(String providerId, AnomalyMetric metric, AnomalyState state);

        List<Anomaly> findByState(AnomalyState state);

        @Query(value = "select nextval('anomaly_seq')", nativeQuery = true)
        long nextSeq();
    }

    public interface ActivityRepo extends JpaRepository<ActivityEvent, Long> {
        List<ActivityEvent> findAllByOrderByIdDesc(Pageable page);
    }

    public interface AuditRepo extends JpaRepository<PaymentAudit, Long> {
        List<PaymentAudit> findByPaymentIdOrderByAt(String paymentId);
    }

    public interface PolicyRepo extends JpaRepository<RoutingPolicyEntity, Integer> {}
}
