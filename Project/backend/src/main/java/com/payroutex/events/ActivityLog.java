package com.payroutex.events;

import com.payroutex.persistence.ActivityEvent;
import com.payroutex.persistence.Repos;
import java.time.Instant;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

/** Operator-facing activity stream: persisted, logged and pushed to connected consoles. */
@Service
public class ActivityLog {
    private static final Logger log = LoggerFactory.getLogger("payroutex.activity");

    public enum Severity { INFO, OK, WARN, ERROR }

    private final Repos.ActivityRepo repo;
    private final SseBroadcaster sse;

    public ActivityLog(Repos.ActivityRepo repo, SseBroadcaster sse) {
        this.repo = repo;
        this.sse = sse;
    }

    public void log(String providerId, String kind, Severity severity, String message) {
        ActivityEvent e = new ActivityEvent();
        e.at = Instant.now();
        e.providerId = providerId;
        e.kind = kind;
        e.severity = severity.name();
        e.message = message;
        repo.save(e);
        log.info("kind={} provider={} severity={} message=\"{}\"", kind, providerId, severity, message);
        sse.markDirty();
    }

    public List<ActivityEvent> latest(int limit) {
        return repo.findAllByOrderByIdDesc(PageRequest.of(0, Math.min(Math.max(limit, 1), 500)));
    }
}
