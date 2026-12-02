package tw.edu.ncu.ride.model;

import java.time.LocalDateTime;
import java.time.ZoneId;

/** 統一使用台灣時間。 */
public final class TimeUtil {
    public static final ZoneId TAIPEI = ZoneId.of("Asia/Taipei");
    private TimeUtil() {}
    public static LocalDateTime now() { return LocalDateTime.now(TAIPEI); }
}
