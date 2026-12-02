package tw.edu.ncu.ride.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.time.LocalTime;

/** 建立預約共乘的表單資料（date 格式 2026-12-03，time 格式 18:00） */
public record CreateScheduledRideRequest(
        @NotBlank(message = "請輸入目的地") String to,
        @NotNull(message = "請選擇日期") LocalDate date,
        @NotNull(message = "請選擇時間") LocalTime time
) {}
