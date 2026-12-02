package tw.edu.ncu.ride.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tw.edu.ncu.ride.model.PointTransaction;
import java.util.List;

public interface PointTransactionRepository extends JpaRepository<PointTransaction, Long> {
    List<PointTransaction> findByUserIdOrderByCreatedAtDescIdDesc(Long userId);
}
