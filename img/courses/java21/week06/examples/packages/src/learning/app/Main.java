package learning.app;
import learning.library.Book;
public class Main {
    public static void main(String[] args) {
        Book b = new Book("Java");
        System.out.println(b.getTitle());
    }
}
