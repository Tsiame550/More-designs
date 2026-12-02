import java.util.Scanner;
import java.util.Locale;

public class PrecisionDemo {
    public static void main(String[] args) {
        System.out.println(0.1+0.2);
        System.out.println(0.1+0.2==0.3);
        System.out.printf(java.util.Locale.US,"%.2f%n",0.1+0.2);
    }
}
