package tw.edu.ncu.ride.model;

import jakarta.persistence.*;
import java.time.LocalDate;

/** 優惠券（開團時可折抵總車資）。 */
@Entity
@Table(name = "coupons")
public class Coupon {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    /** 折抵金額（元） */
    @Column(nullable = false)
    private int discount;

    @Column(nullable = false, length = 50)
    private String description;

    @Column(nullable = false)
    private LocalDate expiresAt;

    @Column(nullable = false)
    private boolean used;

    protected Coupon() {}

    public Coupon(Long userId, int discount, String description, LocalDate expiresAt) {
        this.userId = userId;
        this.discount = discount;
        this.description = description;
        this.expiresAt = expiresAt;
    }

    public boolean isUsable() { return !used && !expiresAt.isBefore(TimeUtil.now().toLocalDate()); }
    public void markUsed() { this.used = true; }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public int getDiscount() { return discount; }
    public String getDescription() { return description; }
    public LocalDate getExpiresAt() { return expiresAt; }
    public boolean isUsed() { return used; }
}
