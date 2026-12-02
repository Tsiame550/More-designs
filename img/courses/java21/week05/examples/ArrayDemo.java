import java.util.Arrays;
public class ArrayDemo {
 public static void main(String[] args){int[] marks={85,72,96,64,90};System.out.println(marks[2]);int[] a={3,5}, b=a;b[0]=9;int[] c=Arrays.copyOf(a,a.length);c[0]=2;System.out.println(a[0]);System.out.println(c[0]);}
}
