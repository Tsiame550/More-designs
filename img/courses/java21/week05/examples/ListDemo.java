import java.util.ArrayList;
public class ListDemo {public static void main(String[] args){ArrayList<String> names=new ArrayList<>();names.add("Lerato");names.add("Mpho");names.add(1,"Neo");names.set(0,"Thabo");names.remove(2);System.out.println(names);System.out.println(names.size());}}
