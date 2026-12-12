package com.payroutex.events;

/** Where provider metric snapshots are delivered: Kafka when enabled, otherwise straight to the detector. */
public interface MetricSink {
    void accept(MetricFeatures features);
}
