import java.util.Scanner;
import java.util.Locale;

public class ConversionDemo {
    public static void main(String[] args) {
        int count=7;
        double widened=count;
        int truncated=(int)-9.8;
        byte wrapped=(byte)130;
        System.out.println(widened);
        System.out.println(truncated);
        System.out.println(wrapped);
    }
}
