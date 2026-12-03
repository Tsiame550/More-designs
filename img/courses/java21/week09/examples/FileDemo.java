import java.nio.file.*;import java.nio.charset.StandardCharsets;import java.io.*;
public class FileDemo {
 static int count(Path path)throws IOException{int count=0;try(BufferedReader reader=Files.newBufferedReader(path,StandardCharsets.UTF_8)){String line;while((line=reader.readLine())!=null)count++;}return count;}
 public static void main(String[] args)throws IOException{Path dir=Files.createTempDirectory("java-w09-");Path path=dir.resolve("notes.txt");try{try(var w=Files.newBufferedWriter(path,StandardCharsets.UTF_8)){for(String line:new String[]{"first","","third"}){w.write(line);w.newLine();}}System.out.println(count(path));}finally{Files.deleteIfExists(path);Files.deleteIfExists(dir);}}
}
