package tw.edu.ncu.ride.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** 共乘團成員。同一人在同一團只能出現一次（unique 限制）。 */
@Entity
@Table(name = "ride_members",
       uniqueConstraints = @UniqueConstraint(columnNames = {"ride_id", "user_id"}))
public class RideMember {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ride_id")
    private Ride ride;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private AppUser user;

    @Column(nullable = false)
    private LocalDateTime joinedAt = TimeUtil.now();

    protected RideMember() {}

    RideMember(Ride ride, AppUser user) {
        this.ride = ride;
        this.user = user;
    }

    public Long getId() { return id; }
    public Ride getRide() { return ride; }
    public AppUser getUser() { return user; }
    public LocalDateTime getJoinedAt() { return joinedAt; }
}
