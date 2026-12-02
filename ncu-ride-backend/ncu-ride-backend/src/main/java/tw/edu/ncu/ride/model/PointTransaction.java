package tw.edu.ncu.ride.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** 點數明細（每一筆加點或扣點）。 */
@Entity
@Table(name = "point_transactions")
public class PointTransaction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false)
    private int amount;

    @Column(nullable = false, length = 100)
    private String description;

    @Column(length = 10)
    private String icon;

    @Column(nullable = false)
    private LocalDateTime createdAt = TimeUtil.now();

    protected PointTransaction() {}

    public PointTransaction(Long userId, int amount, String description, String icon) {
        this.userId = userId;
        this.amount = amount;
        this.description = description;
        this.icon = icon;
    }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public int getAmount() { return amount; }
    public String getDescription() { return description; }
    public String getIcon() { return icon; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
