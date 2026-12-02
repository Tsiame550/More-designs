public class Example02 {
    public static void main(String[] args) {
        int mark = 76;
        if (mark < 0 || mark > 100) {
            System.out.println("Invalid");
        } else if (mark >= 80) {
            System.out.println("Distinction");
        } else if (mark >= 50) {
            System.out.println("Pass");
        } else {
            System.out.println("Retry");
        }
    }
}
