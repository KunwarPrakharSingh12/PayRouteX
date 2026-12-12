package com.payroutex.persistence;

import com.payroutex.model.*;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

/** JPA entity for table merchant; persistence layer only, mapped to API DTOs by the api package. */
@Entity
@Table(name = "merchant")
public class Merchant {
    @Id @Column(name = "merchant_id")
    public String merchantId;

    @Column(name = "name")
    public String name;

    @Enumerated(EnumType.STRING) @Column(name = "status")
    public MerchantStatus status;

    @Column(name = "created_at")
    public Instant createdAt;

}
