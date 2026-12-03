import java.io.*;
public class SerializationDemo {record Note(String text) implements Serializable{} public static void main(String[] args)throws IOException{var bytes=new ByteArrayOutputStream();try(var out=new ObjectOutputStream(bytes)){out.writeObject(new Note("Java"));}System.out.println(bytes.size()>0);}}
