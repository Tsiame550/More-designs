public class Example12 {
    public static void main(String[] args) {
        outer:
        for (int row = 1; row <= 3; row++) {
            for (int col = 1; col <= 3; col++) {
                if (col == 2) { continue outer; }
                System.out.println(row + ":" + col);
            }
        }
    }
}
