public class InheritanceDemo {
    static class Person {
        private final String name;
        Person(String name) {
            if (name == null || name.isBlank()) throw new IllegalArgumentException("Name required");
            this.name = name;
        }
        public String getName() { return name; }
    }
    static class Student extends Person {
        private final int number;
        Student(String name, int number) { super(name); this.number = number; }
        public int getNumber() { return number; }
    }
    static class Teacher extends Person { Teacher(String name) { super(name); } }
    public static void main(String[] args) {
        Student s = new Student("Ada", 42);
        Teacher t = new Teacher("Neo");
        System.out.println(s.getName());
        System.out.println(s.getNumber());
        System.out.println(t.getName());
    }
}
