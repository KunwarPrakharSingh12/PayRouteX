package com.payroutex.events;

import java.io.IOException;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicBoolean;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * Server-Sent Events channel for the console. Any message tells the UI to refetch the data it is showing.
 * Events are unnamed so the browser EventSource onmessage handler receives them. Messages are coalesced: at most one "refresh" per second when state changed, plus a heartbeat every 5 seconds.
 */
@Component
public class SseBroadcaster {
    private static final Logger log = LoggerFactory.getLogger(SseBroadcaster.class);
    private static final long EMITTER_TIMEOUT_MS = 0L; // no server-side timeout; clients reconnect on their own
    private static final int HEARTBEAT_EVERY_TICKS = 5;

    private final List<SseEmitter> emitters = new CopyOnWriteArrayList<>();
    private final AtomicBoolean dirty = new AtomicBoolean(true);
    private int ticks;

    public SseEmitter subscribe() {
        SseEmitter emitter = new SseEmitter(EMITTER_TIMEOUT_MS);
        emitters.add(emitter);
        emitter.onCompletion(() -> emitters.remove(emitter));
        emitter.onTimeout(() -> emitters.remove(emitter));
        emitter.onError(e -> emitters.remove(emitter));
        try {
            emitter.send(SseEmitter.event().data("connected"));
        } catch (IOException e) {
            emitters.remove(emitter);
        }
        return emitter;
    }

    public void markDirty() {
        dirty.set(true);
    }

    @EventListener
    void on(DomainEvent event) {
        markDirty();
    }

    public int connections() {
        return emitters.size();
    }

    @Scheduled(fixedRate = 1000)
    void flush() {
        ticks++;
        boolean refresh = dirty.getAndSet(false);
        if (!refresh && ticks % HEARTBEAT_EVERY_TICKS != 0) return;
        for (SseEmitter emitter : emitters) {
            try {
                emitter.send(SseEmitter.event().data(refresh ? "changed" : "heartbeat"));
            } catch (IOException | IllegalStateException e) {
                emitters.remove(emitter);
                log.debug("Dropped SSE client: {}", e.getMessage());
            }
        }
    }
}
