package tw.edu.ncu.ride.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tw.edu.ncu.ride.dto.MessageDto;
import tw.edu.ncu.ride.model.AppUser;
import tw.edu.ncu.ride.model.ChatMessage;
import tw.edu.ncu.ride.model.Ride;
import tw.edu.ncu.ride.repository.ChatMessageRepository;
import tw.edu.ncu.ride.repository.RideRepository;

import java.util.List;

/** 共乘聊天室（UCD S-5） */
@Service
public class ChatService {
    private final ChatMessageRepository messages;
    private final RideRepository rides;

    public ChatService(ChatMessageRepository messages, RideRepository rides) {
        this.messages = messages;
        this.rides = rides;
    }

    @Transactional(readOnly = true)
    public List<MessageDto> list(Long rideId) {
        if (!rides.existsById(rideId)) throw ApiException.notFound("找不到行程");
        return messages.findByRideIdOrderByCreatedAtAscIdAsc(rideId).stream().map(MessageDto::from).toList();
    }

    @Transactional
    public MessageDto send(Long rideId, AppUser user, String text) {
        Ride ride = rides.findById(rideId).orElseThrow(() -> ApiException.notFound("找不到行程"));
        if (!ride.hasMember(user.getId())) {
            throw ApiException.forbidden("加入共乘後才能在聊天室發言");
        }
        return MessageDto.from(messages.save(ChatMessage.userMessage(rideId, user, text.trim())));
    }
}
