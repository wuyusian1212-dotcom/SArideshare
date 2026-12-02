package tw.edu.ncu.ride.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tw.edu.ncu.ride.model.ChatMessage;
import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findByRideIdOrderByCreatedAtAscIdAsc(Long rideId);
}
