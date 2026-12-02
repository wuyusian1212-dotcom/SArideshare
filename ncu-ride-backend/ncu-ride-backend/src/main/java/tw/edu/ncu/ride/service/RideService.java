package tw.edu.ncu.ride.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tw.edu.ncu.ride.dto.*;
import tw.edu.ncu.ride.model.*;
import tw.edu.ncu.ride.repository.*;

import java.time.LocalDateTime;
import java.util.List;

/** 共乘團的主要業務邏輯（對應 UCD UC-01 Join Ride）。 */
@Service
public class RideService {
    public static final String DEFAULT_ORIGIN = "中央大學 正門";
    public static final int JOIN_POINTS = 10;
    public static final int SCHEDULED_DEFAULT_FARE = 200;

    private final RideRepository rides;
    private final ChatMessageRepository messages;
    private final PointTransactionRepository points;
    private final CouponRepository coupons;
    private final AppUserRepository users;

    public RideService(RideRepository rides, ChatMessageRepository messages,
                       PointTransactionRepository points, CouponRepository coupons,
                       AppUserRepository users) {
        this.rides = rides;
        this.users = users;
        this.messages = messages;
        this.points = points;
        this.coupons = coupons;
    }

    /** Normal Flow 1–3：列出即時揪團或預約共乘 */
    @Transactional(readOnly = true)
    public List<RideDto> list(boolean scheduled) {
        return rides.findByScheduledOrderByDepartureTimeAsc(scheduled).stream().map(RideDto::from).toList();
    }

    @Transactional(readOnly = true)
    public RideDto get(Long rideId) {
        return RideDto.from(rides.findById(rideId).orElseThrow(() -> ApiException.notFound("找不到行程")));
    }

    /** Normal Flow 8–11：確認加入（S-2 資格檢核 → S-3 更新成員 → S-4 發放點數），全部在同一個交易內 */
    @Transactional
    public JoinResponse join(Long rideId, AppUser currentUser) {
        AppUser user = users.findById(currentUser.getId())
                .orElseThrow(() -> ApiException.unauthorized("請先登入"));
        // S-2：鎖住這一筆共乘團再檢查，避免同時加入造成超收
        Ride ride = rides.findByIdForUpdate(rideId)
                .orElseThrow(() -> ApiException.notFound("找不到行程"));          // S-2, 2a1
        if (ride.hasMember(user.getId())) {
            throw ApiException.conflict("你已加入此行程");                      // S-2, 4a1
        }
        if (ride.isFull()) {
            throw ApiException.conflict("已滿團");                              // S-2, 3a1
        }

        // S-3：更新成員、人數，並在聊天室發系統訊息
        ride.addMember(user);
        messages.save(ChatMessage.systemMessage(ride.getId(), user.getName() + " 加入了共乘"));

        // S-4：發放 +10 共乘點數並記錄明細
        user.addPoints(JOIN_POINTS);
        points.save(new PointTransaction(user.getId(), JOIN_POINTS,
                "加入共乘（" + shortName(ride.getOrigin()) + "→" + ride.getDestination() + "）", "🚗"));

        rides.flush();
        return new JoinResponse(RideDto.from(ride), user.getPoints(), ride.fareShareFor(ride.getHeadcount()));
    }

    /** 新開即時揪團 */
    @Transactional
    public RideDto createInstant(CreateInstantRideRequest req, AppUser user) {
        int discount = 0;
        if (req.couponId() != null) {
            Coupon c = coupons.findById(req.couponId())
                    .filter(x -> x.getUserId().equals(user.getId()) && x.isUsable())
                    .orElseThrow(() -> ApiException.badRequest("優惠券無法使用"));
            discount = c.getDiscount();
            c.markUsed();
        }
        Ride ride = new Ride(DEFAULT_ORIGIN, req.to().trim(),
                TimeUtil.now().plusMinutes(req.minutes()), false, "other",
                req.seats(), Math.max(0, req.fare() - discount), user);
        return RideDto.from(rides.save(ride));
    }

    /** 建立預約共乘 */
    @Transactional
    public RideDto createScheduled(CreateScheduledRideRequest req, AppUser user) {
        LocalDateTime departure = LocalDateTime.of(req.date(), req.time());
        if (departure.isBefore(TimeUtil.now())) {
            throw ApiException.badRequest("預約時間需晚於現在");
        }
        Ride ride = new Ride(DEFAULT_ORIGIN, req.to().trim(), departure, true, "station",
                4, SCHEDULED_DEFAULT_FARE, user);
        return RideDto.from(rides.save(ride));
    }

    private static String shortName(String origin) {
        return origin.startsWith("中央大學") ? "中大" : origin;
    }
}
