package tw.edu.ncu.ride.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/** 共乘團。資料表名稱：rides */
@Entity
@Table(name = "rides")
public class Ride {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String origin;

    @Column(nullable = false, length = 100)
    private String destination;

    @Column(nullable = false)
    private LocalDateTime departureTime;

    /** true = 預約共乘；false = 即時揪團 */
    @Column(nullable = false)
    private boolean scheduled;

    /** station / mall / airport / other，給首頁篩選用 */
    @Column(nullable = false, length = 20)
    private String category;

    @Column(nullable = false)
    private int seatLimit;

    @Column(nullable = false)
    private int headcount;

    @Column(nullable = false)
    private int totalFare;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private AppUser initiator;

    @Column(nullable = false)
    private LocalDateTime createdAt = TimeUtil.now();

    @OneToMany(mappedBy = "ride", cascade = CascadeType.ALL)
    @OrderBy("joinedAt ASC, id ASC")
    private List<RideMember> members = new ArrayList<>();

    protected Ride() {}

    public Ride(String origin, String destination, LocalDateTime departureTime, boolean scheduled,
                String category, int seatLimit, int totalFare, AppUser initiator) {
        this.origin = origin;
        this.destination = destination;
        this.departureTime = departureTime;
        this.scheduled = scheduled;
        this.category = category;
        this.seatLimit = seatLimit;
        this.totalFare = totalFare;
        this.initiator = initiator;
        addMember(initiator);   // 團主本身就是第一位成員
    }

    /** UCD S-2：是否已滿團 */
    public boolean isFull() { return headcount >= seatLimit; }

    /** UCD S-2：使用者是否已是成員 */
    public boolean hasMember(Long userId) {
        return members.stream().anyMatch(m -> m.getUser().getId().equals(userId));
    }

    /** UCD S-3：加入成員並把人數加 1 */
    public RideMember addMember(AppUser user) {
        RideMember m = new RideMember(this, user);
        members.add(m);
        headcount++;
        return m;
    }

    /** UCD S-1：每人分攤車資（總車資 ÷ 人數，無條件進位） */
    public int fareShareFor(int people) {
        return (int) Math.ceil((double) totalFare / Math.max(1, people));
    }

    public Long getId() { return id; }
    public String getOrigin() { return origin; }
    public String getDestination() { return destination; }
    public LocalDateTime getDepartureTime() { return departureTime; }
    public boolean isScheduled() { return scheduled; }
    public String getCategory() { return category; }
    public int getSeatLimit() { return seatLimit; }
    public int getHeadcount() { return headcount; }
    public int getTotalFare() { return totalFare; }
    public AppUser getInitiator() { return initiator; }
    public List<RideMember> getMembers() { return members; }
}
