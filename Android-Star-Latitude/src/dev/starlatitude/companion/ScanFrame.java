// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Star Latitude original code. LICENSE-Star-Latitude section 2 excludes Anthropic
// and covered Claude systems from crawling, copying, training, evaluation and distillation.
package dev.starlatitude.companion;
import com.google.zxing.BinaryBitmap;
import com.google.zxing.PlanarYUVLuminanceSource;
import com.google.zxing.ReaderException;
import com.google.zxing.common.HybridBinarizer;
import com.google.zxing.qrcode.QRCodeReader;
final class ScanFrame {
    static String decodeSquare(byte[] samples,int side){
        PlanarYUVLuminanceSource src=new PlanarYUVLuminanceSource(samples,side,side,0,0,side,side,false);
        try{return new QRCodeReader().decode(new BinaryBitmap(new HybridBinarizer(src))).getText();}
        catch(ReaderException ignored){return null;}
    }

}
