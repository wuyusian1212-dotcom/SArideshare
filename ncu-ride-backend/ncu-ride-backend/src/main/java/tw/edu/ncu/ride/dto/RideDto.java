package tw.edu.ncu.ride.dto;

import tw.edu.ncu.ride.model.Ride;
import tw.edu.ncu.ride.model.RideMember;
import tw.edu.ncu.ride.model.TimeUtil;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * 傳給前端的共乘團資料。欄位名稱刻意和原本 script.js 的假資料一樣，
 * 所以前端畫卡片的程式幾乎不用改。
 */
public record RideDto(
        String id,
        String from,
        String to,
        String time,
        long countdown,
        int people,
        int max,
        int fare,
        String category,
        boolean scheduled,
        List<String> members,
        List<String> memberUids,
        String departureTime
) {
    private static final DateTimeFormatter HM = DateTimeFormatter.ofPattern("HH:mm");
    private static final DateTimeFormatter MDHM = DateTimeFormatter.ofPattern("MM/dd HH:mm");

    public static RideDto from(Ride r) {
        LocalDateTime now = TimeUtil.now();
        long minutesLeft = Math.max(0, (long) Math.ceil(
                Duration.between(now, r.getDepartureTime()).getSeconds() / 60.0));
        return new RideDto(
                String.valueOf(r.getId()),
                r.getOrigin(),
                r.getDestination(),
                timeLabel(r, now, minutesLeft),
                r.isScheduled() ? 0 : minutesLeft,
                r.getHeadcount(),
                r.getSeatLimit(),
                r.getTotalFare(),
                r.getCategory(),
                r.isScheduled(),
                r.getMembers().stream().map(m -> m.getUser().initial()).toList(),
                r.getMembers().stream().map(RideMember::getUser).map(u -> String.valueOf(u.getId())).toList(),
                r.getDepartureTime().toString()
        );
    }

    private static String timeLabel(Ride r, LocalDateTime now, long minutesLeft) {
        if (!r.isScheduled()) {
            return minutesLeft <= 1 ? "現在" : minutesLeft + "分鐘後";
        }
        LocalDateTime t = r.getDepartureTime();
        if (t.toLocalDate().equals(now.toLocalDate())) return "今天 " + t.format(HM);
        if (t.toLocalDate().equals(now.toLocalDate().plusDays(1))) return "明天 " + t.format(HM);
        return t.format(MDHM);
    }
}
