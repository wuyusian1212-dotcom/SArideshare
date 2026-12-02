package tw.edu.ncu.ride.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tw.edu.ncu.ride.model.Coupon;
import java.util.List;

public interface CouponRepository extends JpaRepository<Coupon, Long> {
    List<Coupon> findByUserIdAndUsedFalseOrderByExpiresAtAsc(Long userId);
}
