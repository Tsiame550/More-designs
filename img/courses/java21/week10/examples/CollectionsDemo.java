import java.util.*;
public class CollectionsDemo {
    record ProductCode(int number) {}
    record Product(String code, String name, int price) implements Comparable<Product> {
        public int compareTo(Product other) {
            int c = code.compareTo(other.code());
            if (c != 0) return c;
            c = name.compareTo(other.name());
            return c != 0 ? c : Integer.compare(price, other.price());
        }
    }
    static final Comparator<Product> BY_PRICE = new Comparator<Product>() {
        public int compare(Product a, Product b) {
            int c = Integer.compare(a.price(), b.price());
            return c != 0 ? c : a.code().compareTo(b.code());
        }
    };
    public static void main(String[] args) {
        List<String> names = new ArrayList<>(List.of("Ada", "Neo", "Sam"));
        names.add(1, "Lerato");
        System.out.println(names.get(2));
        names.remove(0);
        System.out.println(names);
        Set<String> ordered = new LinkedHashSet<>();
        Set<String> sorted = new TreeSet<>();
        for (String n : List.of("Neo", "Ada", "Neo")) {
            ordered.add(n); sorted.add(n);
        }
        System.out.println(ordered);
        System.out.println(sorted);
        Map<String, Integer> prices = new LinkedHashMap<>();
        prices.put("P01", 20); prices.put("P02", 50); prices.put("P01", 25);
        System.out.println(prices.get("P01"));
        System.out.println(prices.get("P03"));
        System.out.println(prices.getOrDefault("P03", 0));
        Map<ProductCode, String> titles = new HashMap<>();
        titles.put(new ProductCode(7), "Pen");
        System.out.println(titles.get(new ProductCode(7)));
        Queue<Integer> q = new PriorityQueue<>(List.of(4,1,3));
        while (!q.isEmpty()) System.out.println(q.poll());
        List<Product> products = new ArrayList<>(List.of(new Product("P02","Book",50), new Product("P01","Pen",20), new Product("P03","Bag",50)));
        products.sort(BY_PRICE);
        for (Product product : products) System.out.println(product.code());
        List<String> list = new ArrayList<>(List.of("Ada", "", "Neo"));
        Iterator<String> it = list.iterator();
        while (it.hasNext()) if (it.next().isEmpty()) it.remove();
        System.out.println(list);
        List<Integer> values = new ArrayList<>(List.of(5,2,4));
        Collections.sort(values); System.out.println(values);
        System.out.println(Collections.binarySearch(values,4));
        Collections.reverse(values); System.out.println(values);
        System.out.println(Collections.frequency(values,4));
    }
}
