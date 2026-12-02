import java.util.Arrays;
public class Algorithms {
 static int linearSearch(int[] a,int t){for(int i=0;i<a.length;i++)if(a[i]==t)return i;return -1;}
 static int binarySearch(int[] a,int t){int low=0,high=a.length-1;while(low<=high){int mid=low+(high-low)/2;if(a[mid]==t)return mid;if(a[mid]<t)low=mid+1;else high=mid-1;}return -1;}
 static void bubble(int[] a){for(int end=a.length-1;end>0;end--)for(int j=0;j<end;j++)if(a[j]>a[j+1]){int tmp=a[j];a[j]=a[j+1];a[j+1]=tmp;}}
 static void selection(int[] a){for(int i=0;i<a.length-1;i++){int min=i;for(int j=i+1;j<a.length;j++)if(a[j]<a[min])min=j;int t=a[i];a[i]=a[min];a[min]=t;}}
 static void insertion(int[] a){for(int i=1;i<a.length;i++){int key=a[i],j=i-1;while(j>=0&&a[j]>key){a[j+1]=a[j];j--;}a[j+1]=key;}}
 public static void main(String[] args){int[] a={5,2,4};bubble(a);System.out.println(Arrays.toString(a));System.out.println(binarySearch(a,4));}
}
