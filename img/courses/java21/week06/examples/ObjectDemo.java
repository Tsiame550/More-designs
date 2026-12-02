public class ObjectDemo {
    static class Book {
        String title;
        int copies;
        void borrow() { if (copies > 0) copies--; }
    }
    static class Student {
        String name;
        int mark;
        Student(String name, int mark) { this.name = name; this.mark = mark; }
        Student(String name) { this(name, 0); }
    }
    public static void main(String[] args) {
        Book first = new Book(); first.title = "Java"; first.copies = 3;
        Book second = new Book(); second.title = "Math"; second.copies = 2;
        first.borrow();
        System.out.println(first.copies); System.out.println(second.copies);
        Student a = new Student("Ada", 82); Student b = a;
        b.mark = 90; Student c = new Student("Ada", 82); b = null;
        System.out.println(a.mark); System.out.println(c.mark);
        System.out.println(new Student("Neo").mark);
    }
}
