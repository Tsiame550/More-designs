import java.util.*;
import java.util.function.*;
import java.util.stream.*;
public class GenericsStreamsDemo {
    static class Box<T> {
        private final T value;
        Box(T value) { this.value = value; }
        T get() { return value; }
    }
    interface Source<T> { T read(); }
    static class NameSource implements Source<String> {
        public String read() { return "Ada"; }
    }
    static <T> T first(List<T> items) {
        if (items.isEmpty()) throw new IllegalArgumentException("Empty list");
        return items.get(0);
    }
    static <T extends Number> double asDouble(T value) { return value.doubleValue(); }
    static double sum(List<? extends Number> values) {
        double total = 0;
        for (Number value : values) total += value.doubleValue();
        return total;
    }
    static void addScore(List<? super Integer> values) { values.add(85); }
    public static void main(String[] args) {
        Box<String> name = new Box<>("Ada");
        Box<Integer> score = new Box<>(85);
        System.out.println(name.get() + ": " + score.get());
        System.out.println(first(List.of("Ada", "Neo")));
        System.out.println(first(List.of(85, 90)));
        System.out.println(asDouble(7));
        System.out.println(sum(List.of(2, 3)));
        List<Number> scores = new ArrayList<>(); addScore(scores);
        System.out.println(scores);
        Predicate<Integer> passes = mark -> mark >= 50;
        System.out.println(passes.test(63)); System.out.println(passes.test(42));
        Function<String, Integer> length = String::length;
        Consumer<String> display = System.out::println;
        Supplier<String> greeting = () -> "Hello";
        Comparator<String> byLength = (a,b) -> Integer.compare(a.length(),b.length());
        System.out.println(length.apply("Java")); display.accept(greeting.get());
        System.out.println(byLength.compare("A", "Java"));
        Function<String, Integer> parse = Integer::parseInt;
        Supplier<ArrayList<String>> create = ArrayList::new;
        System.out.println(parse.apply("42")); System.out.println(create.get().size());
        List<Integer> marks = List.of(40,65,80,50);
        System.out.println(marks.stream().filter(passes).map(n->n+5).toList());
        List<List<String>> clubs = List.of(List.of("Ada","Neo"),List.of("Neo","Sam"));
        System.out.println(clubs.stream().flatMap(List::stream).distinct().sorted().toList());
        System.out.println(List.of(60,90,60,75).stream().distinct().sorted(Comparator.reverseOrder()).limit(2).toList());
        System.out.println(List.of(20,50,30).stream().reduce(0,Integer::sum));
        System.out.println(List.of("Book","Pen","Book").stream().collect(Collectors.groupingBy(s->s,Collectors.counting())).get("Book"));
        var groups = List.of(40,65,80).stream().collect(Collectors.partitioningBy(passes));
        System.out.println(groups.get(true)); System.out.println(groups.get(false));
        System.out.println(IntStream.rangeClosed(1,5).sum());
        System.out.println(List.of("Ada","Neo","Java").stream().mapToInt(String::length).sum());
        System.out.println(List.of(1,2,3,4).parallelStream().reduce(0,Integer::sum));
        System.out.println(List.of(40,45).stream().filter(passes).findFirst().orElse(-1));
        Optional<String> opt = Optional.of("Ada"); opt.ifPresent(display);
        System.out.println(opt.map(String::length).orElse(0));
    }
}
