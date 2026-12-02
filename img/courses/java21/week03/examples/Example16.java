import java.util.Random;
public class Example16 {
    public static void main(String[] args) {
        Random random = new Random();
        int target = random.nextInt(10) + 1;
        System.out.println(target);
    }
}
