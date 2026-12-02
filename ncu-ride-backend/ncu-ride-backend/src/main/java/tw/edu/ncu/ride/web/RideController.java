package tw.edu.ncu.ride.web;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tw.edu.ncu.ride.dto.*;
import tw.edu.ncu.ride.service.CurrentUserService;
import tw.edu.ncu.ride.service.RideService;

import java.util.List;

/**
 * 共乘團 API
 *   GET  /api/rides?scheduled=false   列出即時揪團（true = 預約共乘）
 *   GET  /api/rides/{id}              單一共乘團
 *   POST /api/rides/{id}/join         加入共乘（UCD UC-01）
 *   POST /api/rides/instant           新開即時揪團
 *   POST /api/rides/scheduled         建立預約共乘
 */
@RestController
@RequestMapping("/api/rides")
public class RideController {
    private final RideService rideService;
    private final CurrentUserService currentUser;

    public RideController(RideService rideService, CurrentUserService currentUser) {
        this.rideService = rideService;
        this.currentUser = currentUser;
    }

    @GetMapping
    public List<RideDto> list(@RequestParam(defaultValue = "false") boolean scheduled) {
        return rideService.list(scheduled);
    }

    @GetMapping("/{id}")
    public RideDto get(@PathVariable Long id) {
        return rideService.get(id);
    }

    @PostMapping("/{id}/join")
    public JoinResponse join(@PathVariable Long id,
                             @RequestHeader(value = "X-User-Id", required = false) String userId) {
        return rideService.join(id, currentUser.require(userId));
    }

    @PostMapping("/instant")
    @ResponseStatus(HttpStatus.CREATED)
    public RideDto createInstant(@Valid @RequestBody CreateInstantRideRequest req,
                                 @RequestHeader(value = "X-User-Id", required = false) String userId) {
        return rideService.createInstant(req, currentUser.require(userId));
    }

    @PostMapping("/scheduled")
    @ResponseStatus(HttpStatus.CREATED)
    public RideDto createScheduled(@Valid @RequestBody CreateScheduledRideRequest req,
                                   @RequestHeader(value = "X-User-Id", required = false) String userId) {
        return rideService.createScheduled(req, currentUser.require(userId));
    }
}
