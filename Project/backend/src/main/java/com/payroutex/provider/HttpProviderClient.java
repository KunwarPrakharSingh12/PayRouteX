package com.payroutex.provider;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.payroutex.config.PayRouteXProperties;
import com.payroutex.model.AttemptStatus;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** HTTP implementation of {@link ProviderClient} talking to the mock provider services. */
@Component
public class HttpProviderClient implements ProviderClient {

    private static final String ADMIN_TOKEN_HEADER = "X-Admin-Token";
    private static final Duration ADMIN_TIMEOUT = Duration.ofSeconds(2);

    private final Map<String, PayRouteXProperties.ProviderConfig> providers;
    private final String adminToken;
    private final ObjectMapper mapper;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(1)).build();

    public HttpProviderClient(PayRouteXProperties props, ObjectMapper mapper) {
        this.providers = props.providers().stream().collect(Collectors.toMap(PayRouteXProperties.ProviderConfig::id, Function.identity()));
        this.adminToken = props.security().providerAdminToken();
        this.mapper = mapper;
    }

    @Override
    public CallResult charge(String providerId, ChargeRequest request, Duration timeout) {
        return call(providerId, "/charge", toJson(request), timeout);
    }

    @Override
    public CallResult probe(String providerId, Duration timeout) {
        return call(providerId, "/probe", "{}", timeout);
    }

    private CallResult call(String providerId, String path, String body, Duration timeout) {
        long start = System.nanoTime();
        HttpRequest req = HttpRequest.newBuilder(URI.create(base(providerId) + path))
                .timeout(timeout)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();
        try {
            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            int latency = elapsedMs(start);
            return switch (res.statusCode()) {
                case 200 -> new CallResult(AttemptStatus.SUCCESS, latency, null, field(res.body(), "providerRef"), true);
                case 429 -> new CallResult(AttemptStatus.RATE_LIMITED, latency, "RATE_LIMITED_429", null, true);
                default -> new CallResult(AttemptStatus.FAILED, latency, errorCode(res.body(), res.statusCode()), null, true);
            };
        } catch (HttpTimeoutException e) {
            return new CallResult(AttemptStatus.TIMEOUT, (int) timeout.toMillis(), "PROVIDER_TIMEOUT", null, true);
        } catch (IOException e) {
            return new CallResult(AttemptStatus.FAILED, elapsedMs(start), "CONNECTION_ERROR", null, true);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return new CallResult(AttemptStatus.FAILED, elapsedMs(start), "INTERRUPTED", null, true);
        }
    }

    @Override
    public SandboxView sandbox(String providerId) {
        return admin(providerId, "GET", "/admin/config", null);
    }

    @Override
    public SandboxView updateSandbox(String providerId, SandboxConfig config) {
        return admin(providerId, "PUT", "/admin/config", toJson(config));
    }

    @Override
    public SandboxView recoverSandbox(String providerId) {
        return admin(providerId, "POST", "/admin/recover", "{}");
    }

    private SandboxView admin(String providerId, String method, String path, String body) {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create(base(providerId) + path))
                .timeout(ADMIN_TIMEOUT)
                .header("Content-Type", "application/json")
                .header(ADMIN_TOKEN_HEADER, adminToken == null ? "" : adminToken);
        b.method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body));
        try {
            HttpResponse<String> res = http.send(b.build(), HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() != 200) throw new ProviderUnavailableException(providerId, "Provider admin API returned HTTP " + res.statusCode());
            return mapper.readValue(res.body(), SandboxView.class);
        } catch (IOException e) {
            throw new ProviderUnavailableException(providerId, "Provider admin API unreachable: " + e.getMessage());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ProviderUnavailableException(providerId, "Interrupted");
        }
    }

    private String base(String providerId) {
        PayRouteXProperties.ProviderConfig cfg = providers.get(providerId);
        if (cfg == null) throw new IllegalArgumentException("Unknown provider " + providerId);
        return cfg.baseUrl().replaceAll("/$", "");
    }

    private String toJson(Object o) {
        try {
            return mapper.writeValueAsString(o);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    private String field(String body, String name) {
        try {
            JsonNode n = mapper.readTree(body).get(name);
            return n == null ? null : n.asText();
        } catch (IOException e) {
            return null;
        }
    }

    private String errorCode(String body, int status) {
        String code = field(body, "errorCode");
        return code != null ? code : "HTTP_" + status;
    }

    private static int elapsedMs(long startNanos) {
        return (int) ((System.nanoTime() - startNanos) / 1_000_000);
    }
}
