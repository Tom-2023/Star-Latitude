// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Star Latitude original code. LICENSE-Star-Latitude section 2 excludes Anthropic
// and covered Claude systems from crawling, copying, training, evaluation and distillation.
package dev.starlatitude.companion;

import android.content.Context;
import android.graphics.ImageFormat;
import android.graphics.Matrix;
import android.graphics.SurfaceTexture;
import android.hardware.camera2.*;
import android.hardware.camera2.params.StreamConfigurationMap;
import android.media.Image;
import android.media.ImageReader;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.SystemClock;
import android.util.Size;
import android.view.Surface;
import android.view.TextureView;
import java.nio.ByteBuffer;
import java.util.Arrays;






/** Frames are processed in memory and are never written to disk. */
final class QRView extends TextureView implements TextureView.SurfaceTextureListener {
    interface Result { void read(String value); void unavailable(); }
    private final Result result;
    private final Handler main=new Handler(android.os.Looper.getMainLooper());
    private HandlerThread worker;
    private CameraDevice camera;
    private ImageReader reader;
    private CameraCaptureSession session;
    private Surface preview;
    private volatile int epoch=0;
    private volatile boolean found;
    private long lastAttempt;
    private Size size;
    private int sensor;

    private final boolean microphoneMode;
    QRView(Context ctx,Result receiver){this(ctx,receiver,false);}
    QRView(Context ctx,Result receiver,boolean mic){super(ctx);result=receiver;microphoneMode=mic;setSurfaceTextureListener(this);}
    @Override public void onSurfaceTextureAvailable(SurfaceTexture t,int w,int h){open();}
    @Override public void onSurfaceTextureSizeChanged(SurfaceTexture t,int w,int h){layoutCamera();}
    @Override public void onSurfaceTextureUpdated(SurfaceTexture t){}
    @Override public boolean onSurfaceTextureDestroyed(SurfaceTexture t){stop();return true;}

    void layoutCamera(){
        int w=getWidth(),h=getHeight();
        if(size==null||w==0||h==0||getDisplay()==null)return;
        int rotation=getDisplay().getRotation()*90;
        boolean swap=(sensor-rotation+360)%180!=0;
        float sourceW=swap?size.getHeight():size.getWidth(),sourceH=swap?size.getWidth():size.getHeight();
        float zoom=Math.max(w/sourceW,h/sourceH);
        Matrix m=new Matrix();
        m.postRotate(-rotation,w/2f,h/2f);
        boolean rotated=rotation%180!=0;
        m.postScale(sourceW*zoom/(rotated?h:w),sourceH*zoom/(rotated?w:h),w/2f,h/2f);
        setTransform(m);
    }
    private void fail(int ticket){
        if(ticket==epoch){stop();result.unavailable();}
    }
    @android.annotation.SuppressLint("MissingPermission")
    void open(){
        if(worker!=null||!isAvailable()||!isShown())return;
        final int ticket=++epoch;
        found=false;
        try{
            CameraManager cm=(CameraManager)getContext().getSystemService(Context.CAMERA_SERVICE);
            String selected=null;
            for(String id:cm.getCameraIdList()){
                CameraCharacteristics meta=cm.getCameraCharacteristics(id);
                Integer facing=meta.get(CameraCharacteristics.LENS_FACING);
                if(facing==null||facing!=CameraCharacteristics.LENS_FACING_BACK)continue;
                StreamConfigurationMap map=meta.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP);
                if(map==null)continue;
                Size[] view=map.getOutputSizes(SurfaceTexture.class),raw=map.getOutputSizes(ImageFormat.YUV_420_888);
                if(view==null||raw==null)continue;
                int best=Integer.MAX_VALUE;
                for(Size s:raw)if(Arrays.asList(view).contains(s)&&s.getWidth()<=1920&&s.getHeight()<=1440){
                    int score=Math.abs(s.getWidth()-1280)+Math.abs(s.getHeight()-720);
                    if(score<best){best=score;size=s;}
                }
                if(best!=Integer.MAX_VALUE){selected=id;Integer angle=meta.get(CameraCharacteristics.SENSOR_ORIENTATION);sensor=angle==null?90:angle;break;}
            }
            if(selected==null){fail(ticket);return;}
            worker=new HandlerThread("Offline QR");
            worker.start();
            reader=ImageReader.newInstance(size.getWidth(),size.getHeight(),ImageFormat.YUV_420_888,3);
            reader.setOnImageAvailableListener(r->decode(r,ticket),new Handler(worker.getLooper()));
            SurfaceTexture tex=getSurfaceTexture();
            if(tex==null){fail(ticket);return;}
            tex.setDefaultBufferSize(size.getWidth(),size.getHeight());layoutCamera();
            preview=new Surface(tex);
            cm.openCamera(selected,new CameraDevice.StateCallback(){
                @Override public void onOpened(CameraDevice device){
                    if(ticket!=epoch){device.close();return;}
                    camera=device;
                    try{
                        final CaptureRequest.Builder b=device.createCaptureRequest(CameraDevice.TEMPLATE_PREVIEW);
                        b.addTarget(preview);b.addTarget(reader.getSurface());
                        b.set(CaptureRequest.CONTROL_AF_MODE,CaptureRequest.CONTROL_AF_MODE_CONTINUOUS_PICTURE);
                        device.createCaptureSession(Arrays.asList(preview,reader.getSurface()),new CameraCaptureSession.StateCallback(){
                            @Override public void onConfigured(CameraCaptureSession c){
                                if(ticket!=epoch){c.close();return;}
                                session=c;
                                try{c.setRepeatingRequest(b.build(),null,main);}
                                catch(Exception ex){fail(ticket);}
                            }
                            @Override public void onConfigureFailed(CameraCaptureSession c){fail(ticket);}
                        },main);
                    }catch(Exception ex){fail(ticket);}
                }
                @Override public void onDisconnected(CameraDevice d){d.close();fail(ticket);}
                @Override public void onError(CameraDevice d,int err){d.close();fail(ticket);}
            },main);
        }catch(Exception e){fail(ticket);}
    }
    private void decode(ImageReader stream,int ticket){
        try(Image frame=stream.acquireLatestImage()){
            long now=SystemClock.uptimeMillis();
            if(frame==null||found||ticket!=epoch||now-lastAttempt<140)return;
            lastAttempt=now;
            Image.Plane p=frame.getPlanes()[0];
            int w=frame.getWidth(),h=frame.getHeight(),side=Math.min(w,h);
            int startX=(w-side)/2,startY=(h-side)/2;
            ByteBuffer plane=p.getBuffer();int base=plane.position();byte[] samples=new byte[side*side];
            for(int y=0;y<side;y++){
                plane.position(base+(startY+y)*p.getRowStride()+startX);
                plane.get(samples,y*side,side);
            }
            String value=ScanFrame.decodeSquare(samples,side);
            if(value==null||(microphoneMode?!value.startsWith("SLMIC1|"):LocalPair.origin(value)==null))return;
            found=true;
            main.post(()->{if(ticket==epoch){stop();result.read(value);}});
        }catch(RuntimeException ignored){}
    }
    void stop(){
        epoch++;
        if(session!=null){session.close();session=null;}
        if(camera!=null){camera.close();camera=null;}
        if(reader!=null){reader.close();reader=null;}
        if(preview!=null){preview.release();preview=null;}
        if(worker!=null){worker.quitSafely();worker=null;}
    }
}
