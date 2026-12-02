package tw.edu.ncu.ride.dto;

/** 加入共乘成功後回傳：更新後的共乘團、目前總點數、每人分攤車資 */
public record JoinResponse(RideDto ride, int points, int fareShare) {}
