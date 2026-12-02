import java.util.Scanner;
public class Example15 {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        boolean accepted = false;
        while (!accepted && sc.hasNext()) {
            if (!sc.hasNextInt()) {
                sc.next();
                System.out.println("Enter an integer");
                continue;
            }
            int mark = sc.nextInt();
            if (mark < 0 || mark > 100) {
                System.out.println("Use 0 to 100");
            } else {
                System.out.println("Accepted: " + mark);
                accepted = true;
            }
        }
    }
}
