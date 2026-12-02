import java.util.Scanner;
import java.util.Locale;

public class OverflowDemo {
    public static void main(String[] args) {
        int max=Integer.MAX_VALUE;
        System.out.println(max+1);
        byte small=127;
        small++;
        System.out.println(small);
    }
}
