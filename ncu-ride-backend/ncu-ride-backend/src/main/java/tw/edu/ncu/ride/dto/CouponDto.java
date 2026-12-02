package tw.edu.ncu.ride.dto;

import tw.edu.ncu.ride.model.Coupon;
import java.time.format.DateTimeFormatter;

public record CouponDto(String id, String discount, String desc, String exp) {
    private static final DateTimeFormatter MD = DateTimeFormatter.ofPattern("MM/dd");
    public static CouponDto from(Coupon c) {
        return new CouponDto(String.valueOf(c.getId()), "-$" + c.getDiscount(),
                c.getDescription(), "效期至 " + c.getExpiresAt().format(MD));
    }
}
