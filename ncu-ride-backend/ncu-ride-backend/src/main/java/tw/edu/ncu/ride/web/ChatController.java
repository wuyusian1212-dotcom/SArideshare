package tw.edu.ncu.ride.web;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tw.edu.ncu.ride.dto.MessageDto;
import tw.edu.ncu.ride.dto.SendMessageRequest;
import tw.edu.ncu.ride.service.ChatService;
import tw.edu.ncu.ride.service.CurrentUserService;

import java.util.List;

/**
 * 聊天室 API
 *   GET  /api/rides/{id}/messages   讀取聊天紀錄
 *   POST /api/rides/{id}/messages   發送訊息（限該團成員）
 */
@RestController
@RequestMapping("/api/rides/{rideId}/messages")
public class ChatController {
    private final ChatService chatService;
    private final CurrentUserService currentUser;

    public ChatController(ChatService chatService, CurrentUserService currentUser) {
        this.chatService = chatService;
        this.currentUser = currentUser;
    }

    @GetMapping
    public List<MessageDto> list(@PathVariable Long rideId) {
        return chatService.list(rideId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MessageDto send(@PathVariable Long rideId, @Valid @RequestBody SendMessageRequest req,
                           @RequestHeader(value = "X-User-Id", required = false) String userId) {
        return chatService.send(rideId, currentUser.require(userId), req.text());
    }
}
