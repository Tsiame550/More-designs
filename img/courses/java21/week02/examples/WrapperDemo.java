import java.util.Scanner;
import java.util.Locale;

public class WrapperDemo {
    public static void main(String[] args) {
        Integer boxed=42;
        int ordinary=boxed;
        int parsed=Integer.parseInt("120");
        double decimal=Double.parseDouble("3.5");
        System.out.println(ordinary+parsed);
        System.out.println(decimal);
        System.out.println(Math.pow(2,3));
    }
}
