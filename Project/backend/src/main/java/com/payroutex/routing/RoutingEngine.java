package com.payroutex.routing;

import com.payroutex.model.HealthState;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.random.RandomGenerator;
import org.springframework.stereotype.Component;

/**
 * Transparent weighted routing:
 * score = wS*success + wL*latency + wH*health + wLoad*load, DEGRADED providers are penalised and DOWN providers
 * are excluded. Traffic share is a sharpened normalisation of the scores, capped by the recovery ramp while a
 * provider is being gradually re-admitted.
 */
@Component
public class RoutingEngine {

    /** Sharpness of the score-to-traffic mapping: higher concentrates traffic on the best provider. */
    static final double SHARE_EXPONENT = 6.0;
    /** Latency at which the latency score reaches zero. */
    static final double LATENCY_CEILING_MS = 2000.0;

    public List<ScoreRow> score(List<RoutingInput> inputs, RoutingWeights w) {
        List<ScoreRow> rows = inputs.stream().map(in -> toRow(in, w)).toList();
        double[] weights = new double[rows.size()];
        double total = 0;
        for (int i = 0; i < rows.size(); i++) {
            ScoreRow r = rows.get(i);
            RoutingInput in = inputs.get(i);
            weights[i] = r.eligible() ? Math.pow(r.finalScore(), SHARE_EXPONENT) * (in.recovering() ? in.recoveryRamp() : 1.0) : 0;
            total += weights[i];
        }
        final double sum = total;
        return java.util.stream.IntStream.range(0, rows.size()).mapToObj(i -> rows.get(i).withShare(sum > 0 ? weights[i] / sum : 0)).toList();
    }

    private ScoreRow toRow(RoutingInput in, RoutingWeights w) {
        double successScore = clamp(in.successRate());
        double latencyScore = clamp(1.0 - in.avgLatencyMs() / LATENCY_CEILING_MS);
        double healthScore = clamp(in.healthScore());
        double loadScore = clamp(1.0 - in.load());
        double finalScore = w.success() * successScore + w.latency() * latencyScore + w.health() * healthScore + w.load() * loadScore;
        if (in.state() == HealthState.DEGRADED) finalScore *= w.degradedPenalty();
        boolean eligible = in.state() != HealthState.DOWN;
        return new ScoreRow(in.providerId(), eligible, eligible ? null : "Circuit open: provider is DOWN",
                successScore, latencyScore, healthScore, loadScore, finalScore, 0);
    }

    /** Best eligible provider by score (the "preferred" provider shown to operators). */
    public Optional<ScoreRow> preferred(List<ScoreRow> rows) {
        return rows.stream().filter(ScoreRow::eligible).max(Comparator.comparingDouble(ScoreRow::finalScore));
    }

    /** Samples a provider according to traffic shares, skipping providers that were already tried. */
    public Optional<ScoreRow> select(List<ScoreRow> rows, Set<String> exclude, RandomGenerator rng) {
        List<ScoreRow> pool = rows.stream().filter(r -> r.eligible() && !exclude.contains(r.provider())).toList();
        if (pool.isEmpty()) return Optional.empty();
        double total = pool.stream().mapToDouble(ScoreRow::trafficShare).sum();
        if (total <= 0) return pool.stream().max(Comparator.comparingDouble(ScoreRow::finalScore));
        double x = rng.nextDouble() * total;
        for (ScoreRow r : pool) {
            x -= r.trafficShare();
            if (x <= 0) return Optional.of(r);
        }
        return Optional.of(pool.get(pool.size() - 1));
    }

    public String reason(List<ScoreRow> rows, ScoreRow chosen, boolean fallback) {
        if (chosen == null) return "No eligible provider: every provider circuit is open";
        List<String> excluded = rows.stream().filter(r -> !r.eligible()).map(ScoreRow::provider).toList();
        StringBuilder sb = new StringBuilder();
        if (fallback) sb.append("Fallback after failed attempt; ");
        sb.append(String.format("%s scored %.3f with %.0f%% traffic allocation", chosen.provider(), chosen.finalScore(), chosen.trafficShare() * 100));
        if (!excluded.isEmpty()) sb.append("; ").append(String.join(", ", excluded)).append(" excluded (DOWN)");
        return sb.toString();
    }

    private static double clamp(double v) {
        return Math.min(1.0, Math.max(0.0, v));
    }
}
