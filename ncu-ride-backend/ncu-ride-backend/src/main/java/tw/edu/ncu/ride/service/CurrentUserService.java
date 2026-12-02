package tw.edu.ncu.ride.service;

import org.springframework.stereotype.Service;
import tw.edu.ncu.ride.model.AppUser;
import tw.edu.ncu.ride.repository.AppUserRepository;

/**
 * 找出「目前是誰在操作」。
 * 第一版還沒有登入功能：前端在每個請求的 X-User-Id 標頭帶上使用者編號（預設 1 = 王同學）。
 * 之後做登入時，只要改這個類別即可。
 */
@Service
public class CurrentUserService {
    private final AppUserRepository users;

    public CurrentUserService(AppUserRepository users) { this.users = users; }

    public AppUser require(String userIdHeader) {
        if (userIdHeader == null || userIdHeader.isBlank()) {
            throw ApiException.unauthorized("請先登入");          // UCD S-2, 1a1
        }
        try {
            return users.findById(Long.parseLong(userIdHeader.trim()))
                    .orElseThrow(() -> ApiException.unauthorized("請先登入"));
        } catch (NumberFormatException e) {
            throw ApiException.unauthorized("請先登入");
        }
    }
}
