import java.util.Scanner;
import java.util.Locale;

public class InputDemo {
    public static void main(String[] args) {
        Scanner input=new Scanner(System.in).useLocale(Locale.US);
        System.out.print("Age: ");
        int age=input.nextInt();
        input.nextLine();
        System.out.print("Name: ");
        String name=input.nextLine();
        System.out.println(name+" is "+age);
    }
}
