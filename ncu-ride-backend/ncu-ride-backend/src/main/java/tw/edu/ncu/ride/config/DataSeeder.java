package tw.edu.ncu.ride.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tw.edu.ncu.ride.model.*;
import tw.edu.ncu.ride.repository.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

/**
 * 第一次啟動（資料庫是空的）時，自動放入示範資料：
 * 使用者 1 號「王同學」、10 位其他同學、4 個即時揪團、3 個預約共乘、點數明細與優惠券。
 */
@Component
public class DataSeeder implements CommandLineRunner {
    private final AppUserRepository users;
    private final RideRepository rides;
    private final PointTransactionRepository points;
    private final CouponRepository coupons;

    public DataSeeder(AppUserRepository users, RideRepository rides,
                      PointTransactionRepository points, CouponRepository coupons) {
        this.users = users;
        this.rides = rides;
        this.points = points;
        this.coupons = coupons;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (users.count() > 0) return;   // 已經有資料就不重複放

        AppUser wang = users.save(new AppUser("王同學", "wang@ncu.edu.tw", 280));
        AppUser wang2 = user("王大明", "daming"), lin = user("林小姐", "lin"), chen = user("陳同學", "chen"),
                li = user("李同學", "li"), zhang = user("張小姐", "zhang"), wu = user("吳同學", "wu"),
                zhou = user("周先生", "zhou"), zhao = user("趙同學", "zhao"), sun = user("孫同學", "sun"),
                qian = user("錢同學", "qian"), liu = user("劉同學", "liu");

        LocalDateTime now = TimeUtil.now();
        LocalDate today = now.toLocalDate();

        // 即時揪團
        ride("中央大學 正門", "中壢火車站", now.plusMinutes(8), false, "station", 4, 180, wang2, lin, chen);
        ride("中央大學 宿舍區", "SOGO 百貨", now.plusMinutes(10), false, "mall", 4, 150, li, zhang);
        ride("中央大學 圖書館", "桃園機場", now.plusMinutes(3), false, "airport", 4, 550, wu);
        ride("中央大學 正門", "台北車站", now.plusMinutes(15), false, "station", 4, 480, zhou, zhao, sun, qian);

        // 預約共乘
        ride("中央大學 正門", "中壢火車站", LocalDateTime.of(today.plusDays(1), LocalTime.of(18, 0)), true, "station", 4, 180, wang2, lin);
        ride("中央大學 宿舍區", "高鐵桃園站", LocalDateTime.of(today.plusDays(1), LocalTime.of(7, 30)), true, "station", 4, 320, chen);
        ride("中央大學 正門", "台北車站", LocalDateTime.of(today.plusDays(2), LocalTime.of(17, 0)), true, "station", 4, 480, li, zhang, liu);

        // 王同學的點數明細與優惠券
        points.save(new PointTransaction(wang.getId(), 50, "新用戶獎勵", "🎁"));
        points.save(new PointTransaction(wang.getId(), 10, "完成共乘（中大→中壢站）", "🚗"));
        points.save(new PointTransaction(wang.getId(), 20, "分享好友", "👥"));
        points.save(new PointTransaction(wang.getId(), -20, "兌換折價券 -$20", "🎟"));
        coupons.save(new Coupon(wang.getId(), 20, "車資折扣券", today.plusMonths(4)));
        coupons.save(new Coupon(wang.getId(), 50, "好友分享獎勵", today.plusMonths(5)));
    }

    private AppUser user(String name, String emailPrefix) {
        return users.save(new AppUser(name, emailPrefix + "@ncu.edu.tw", 100));
    }

    private void ride(String from, String to, LocalDateTime time, boolean scheduled, String category,
                      int seats, int fare, AppUser initiator, AppUser... others) {
        Ride r = new Ride(from, to, time, scheduled, category, seats, fare, initiator);
        for (AppUser u : others) r.addMember(u);
        rides.save(r);
    }
}
