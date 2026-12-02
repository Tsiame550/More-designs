import java.util.Arrays;
import java.util.Objects;
public class ValueDemo {
    static final class CourseCode {
        private final String code;
        CourseCode(String code) { this.code = Objects.requireNonNull(code); }
        @Override public boolean equals(Object other) {
            if (this == other) return true;
            if (other == null || getClass() != other.getClass()) return false;
            return code.equals(((CourseCode) other).code);
        }
        @Override public int hashCode() { return code.hashCode(); }
        @Override public String toString() { return code; }
    }
    static final class Scores {
        private final int[] values;
        Scores(int[] input) { values = Arrays.copyOf(input, input.length); }
        public int[] getValues() { return Arrays.copyOf(values, values.length); }
    }
    record Point(int x, int y) {}
    record Mark(String name, int score) {
        Mark {
            if (name == null || name.isBlank() || score < 0 || score > 100)
                throw new IllegalArgumentException("Invalid mark");
        }
    }
    public static void main(String[] args) {
        CourseCode a = new CourseCode("JAVA"), b = new CourseCode("JAVA");
        System.out.println(a == b); System.out.println(a.equals(b));
        System.out.println(a.hashCode() == b.hashCode());
        int[] input = {7,9}; Scores s = new Scores(input);
        input[0] = 99; s.getValues()[1] = 88;
        System.out.println(Arrays.toString(s.getValues()));
        Point p = new Point(2,3); System.out.println(p); System.out.println(p.x());
        System.out.println(p.equals(new Point(2,3)));
    }
}
