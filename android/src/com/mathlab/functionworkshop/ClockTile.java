package com.mathlab.functionworkshop;
import android.service.quicksettings.*;
import android.content.Intent;
import android.app.PendingIntent;
import android.os.Build;
public class ClockTile extends TileService {
    public void onStartListening(){
        Tile t=getQsTile();
        if(t!=null){
            t.setState(ClockService.isActive(this)?Tile.STATE_ACTIVE:Tile.STATE_INACTIVE);
            t.updateTile();
        }
    }
    public void onClick(){
        Intent i=new Intent(this,MainActivity.class).setAction(getPackageName()+".toggleTimer")
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent p=PendingIntent.getActivity(this,17,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        if(Build.VERSION.SDK_INT>=34)startActivityAndCollapse(p);else startActivityAndCollapse(i);
    }
}
