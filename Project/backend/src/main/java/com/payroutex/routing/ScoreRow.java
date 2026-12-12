package com.payroutex.routing;

/** Routing evaluation of one provider: components, final score and resulting traffic allocation. */
public record ScoreRow(
        String provider,
        boolean eligible,
        String exclusionReason,
        double successScore,
        double latencyScore,
        double healthScore,
        double loadScore,
        double finalScore,
        double trafficShare) {

    public ScoreRow withShare(double share) {
        return new ScoreRow(provider, eligible, exclusionReason, successScore, latencyScore, healthScore, loadScore, finalScore, share);
    }
}
