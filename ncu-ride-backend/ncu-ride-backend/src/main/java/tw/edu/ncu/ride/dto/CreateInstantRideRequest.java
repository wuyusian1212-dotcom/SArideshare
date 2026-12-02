package tw.edu.ncu.ride.dto;

import jakarta.validation.constraints.*;

/** 新開即時揪團的表單資料 */
public record CreateInstantRideRequest(
        @NotBlank(message = "請輸入目的地") String to,
        @Min(0) @Max(15) int minutes,
        @Min(2) @Max(4) int seats,
        @Positive(message = "請選擇目的地以估算車資") int fare,
        Long couponId
) {}
