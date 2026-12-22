import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.File;
import javax.imageio.ImageIO;

// Original static background. Keep the lower middle clear for vendor overlays.
public class Standby {
 static Color c(String hex){return Color.decode("#"+hex);}
 static String device;
 static void render(int w,int h)throws Exception{
  BufferedImage im=new BufferedImage(w,h,BufferedImage.TYPE_INT_RGB);
  Graphics2D g=im.createGraphics();g.setRenderingHint(RenderingHints.KEY_ANTIALIASING,RenderingHints.VALUE_ANTIALIAS_OFF);
  Color mint=c("50E9CB"),ink=c("0B1422"),snow=c("EEF6FF"),dim=c("A5BBD0");
  g.setColor(ink);g.fillRect(0,0,w,h);
  g.setColor(c("172B40"));g.fillRoundRect(36,28,44,44,14,14);
  g.setColor(mint);g.setStroke(new BasicStroke(4,BasicStroke.CAP_ROUND,BasicStroke.JOIN_ROUND));
  g.drawPolyline(new int[]{47,57,68},new int[]{60,39,60},3);g.drawLine(56,55,60,55);
  g.setFont(new Font("Segoe UI",1,22));g.setColor(snow);g.drawString("SmartBox",93,58);
  g.setColor(mint);g.drawString("BG",100+g.getFontMetrics().stringWidth("SmartBox"),58);
  g.setColor(dim);g.setFont(new Font("Segoe UI",0,17));g.drawString("0.6.0  RC2",w-121,57);
  int y=h<600?170:270;
  g.setColor(snow);g.setFont(new Font("Segoe UI",1,40));g.drawString("Свържи телефон",39,y);
  g.setColor(dim);g.setFont(new Font("Segoe UI",0,23));g.drawString("Включи Bluetooth и Wi-Fi",41,y+43);
  g.drawString("и избери",41,y+77);g.setColor(mint);g.setFont(new Font("Segoe UI",1,23));g.drawString(device,148,y+77);
  int x=w-159; y+=12;
  for(int r:new int[]{108,88,68}){
   g.setStroke(new BasicStroke(2));g.setColor(c(r==108?"14283B":r==88?"1A3847":"245556"));g.drawOval(x-r,y-r,2*r,2*r);
  }
  g.setColor(mint);g.setStroke(new BasicStroke(4,BasicStroke.CAP_ROUND,BasicStroke.JOIN_ROUND));
  g.drawRoundRect(x-25,y-45,50,90,11,11);g.drawLine(x-6,y+35,x+6,y+35);
  g.setStroke(new BasicStroke(3));g.drawPolyline(new int[]{x-12,x+11,x,x,x+11,x-12},new int[]{y-16,y+7,y+18,y-25,y-14,y+9},6);
  g.setColor(c("253950"));g.drawLine(40,h-70,w-40,h-70);
  g.setColor(dim);g.setFont(new Font("Segoe UI",0,18));g.drawString("Портал през Wi-Fi",40,h-32);
  g.setColor(snow);g.drawString("192.168.1.101",w-40-g.getFontMetrics().stringWidth("192.168.1.101"),h-32);
  g.dispose();
  int[] colors={ink.getRGB(),mint.getRGB(),snow.getRGB(),dim.getRGB(),c("172B40").getRGB(),c("14283B").getRGB(),c("1A3847").getRGB(),c("245556").getRGB(),c("253950").getRGB()};
  byte[] palette=new byte[64*3];
  for(int n=0;n<64;n++)for(int k=0;k<3;k++){
   int shift=16-k*8, base=(colors[0]>>>shift)&255;
   int t=n<9?n:1+(n-9)/19, frac=n<9?20:1+(n-9)%19;
   palette[n*3+k]=(byte)(base+((((colors[t]>>>shift)&255)-base)*frac)/20);
  }
  java.awt.image.IndexColorModel cm=new java.awt.image.IndexColorModel(8,64,palette,0,false);
  BufferedImage screen=new BufferedImage(w,h,BufferedImage.TYPE_BYTE_INDEXED,cm);
  for(int j=0;j<h;j++)for(int i=0;i<w;i++)screen.setRGB(i,j,im.getRGB(i,j));
  ImageIO.write(screen,"png",new File(w+"x"+h+".png"));
 }
 public static void main(String[] args)throws Exception{device=args.length==1?args[0]:"smartBox";render(800,480);render(1024,480);render(768,884);}
}

