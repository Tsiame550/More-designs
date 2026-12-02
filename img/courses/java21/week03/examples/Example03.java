public class Example03 {
    public static void main(String[] args) {
        boolean registered = true;
        boolean available = false;
        if (registered) {
            if (available) {
                System.out.println("Borrow");
            } else {
                System.out.println("Unavailable");
            }
        } else {
            System.out.println("Register first");
        }
    }
}
