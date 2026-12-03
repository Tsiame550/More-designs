package education.more.coverage;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class LoanPolicyTest {
    @Test void standardLoanLastsFourteenDays() {
        assertEquals(LocalDate.of(2026, 12, 17),
            new LoanPolicy().dueDate(LocalDate.of(2026, 12, 3), false));
    }
    // Add meaningful tests for all remaining rules.
}
