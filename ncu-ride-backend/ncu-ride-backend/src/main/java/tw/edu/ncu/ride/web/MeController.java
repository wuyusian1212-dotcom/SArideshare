package tw.edu.ncu.ride.web;

import org.springframework.web.bind.annotation.*;
import tw.edu.ncu.ride.dto.CouponDto;
import tw.edu.ncu.ride.dto.MeDto;
import tw.edu.ncu.ride.dto.PointDto;
import tw.edu.ncu.ride.service.CurrentUserService;
import tw.edu.ncu.ride.service.ProfileService;

import java.util.List;

/**
 * 個人資料 API
 *   GET /api/me           目前使用者與點數
 *   GET /api/me/points    點數明細
 *   GET /api/me/coupons   可用優惠券
 */
@RestController
@RequestMapping("/api/me")
public class MeController {
    private final CurrentUserService currentUser;
    private final ProfileService profile;

    public MeController(CurrentUserService currentUser, ProfileService profile) {
        this.currentUser = currentUser;
        this.profile = profile;
    }

    @GetMapping
    public MeDto me(@RequestHeader(value = "X-User-Id", required = false) String userId) {
        return MeDto.from(currentUser.require(userId));
    }

    @GetMapping("/points")
    public List<PointDto> points(@RequestHeader(value = "X-User-Id", required = false) String userId) {
        return profile.points(currentUser.require(userId));
    }

    @GetMapping("/coupons")
    public List<CouponDto> coupons(@RequestHeader(value = "X-User-Id", required = false) String userId) {
        return profile.coupons(currentUser.require(userId));
    }
}
