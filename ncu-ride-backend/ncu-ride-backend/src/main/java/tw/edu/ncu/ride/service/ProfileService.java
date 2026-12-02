package tw.edu.ncu.ride.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tw.edu.ncu.ride.dto.CouponDto;
import tw.edu.ncu.ride.dto.PointDto;
import tw.edu.ncu.ride.model.AppUser;
import tw.edu.ncu.ride.model.Coupon;
import tw.edu.ncu.ride.repository.CouponRepository;
import tw.edu.ncu.ride.repository.PointTransactionRepository;

import java.util.List;

/** 個人頁：點數明細、優惠券 */
@Service
public class ProfileService {
    private final PointTransactionRepository points;
    private final CouponRepository coupons;

    public ProfileService(PointTransactionRepository points, CouponRepository coupons) {
        this.points = points;
        this.coupons = coupons;
    }

    @Transactional(readOnly = true)
    public List<PointDto> points(AppUser user) {
        return points.findByUserIdOrderByCreatedAtDescIdDesc(user.getId()).stream().map(PointDto::from).toList();
    }

    @Transactional(readOnly = true)
    public List<CouponDto> coupons(AppUser user) {
        return coupons.findByUserIdAndUsedFalseOrderByExpiresAtAsc(user.getId()).stream()
                .filter(Coupon::isUsable).map(CouponDto::from).toList();
    }
}
