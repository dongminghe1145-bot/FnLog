package com.mathlab.functionworkshop;

import android.app.*;
import android.content.*;
import android.os.*;
import android.media.*;
import android.provider.Settings;
import org.json.JSONObject;

/** Schedules the current countdown or all pomodoro phases even when WebView is suspended. */
public class ClockService extends Service {
    private final Handler handler=new Handler(Looper.getMainLooper());
    private SharedPreferences prefs;
    private NotificationManager manager;
    private AlarmManager alarms;
    private PendingIntent wake;
    private Ringtone ringing;
    private static final int RUN=41, END=42;
    static int bootCount(Context c){
        try{return Settings.Global.getInt(c.getContentResolver(),"boot_count",-1);}catch(Exception e){return -1;}
    }
    static PendingIntent alarmIntent(Context c,int flags){
        Intent i=new Intent(c,ClockService.class);
        return Build.VERSION.SDK_INT>=26?PendingIntent.getForegroundService(c,2,i,flags):PendingIntent.getService(c,2,i,flags);
    }
    public IBinder onBind(Intent i){return null;}
    public void onCreate(){
        super.onCreate();
        prefs=getSharedPreferences("clock",0);
        manager=getSystemService(NotificationManager.class);
        alarms=getSystemService(AlarmManager.class);
        wake=alarmIntent(this,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    }
    static boolean isActive(Context c){
        SharedPreferences p=c.getSharedPreferences("clock",0);
        int b=bootCount(c);
        return p.getBoolean("active",false)&&(b<0||p.getInt("boot",-1)==b);
    }
    static void clear(Context c){
        c.getSharedPreferences("clock",0).edit().putBoolean("active",false).apply();
        PendingIntent p=alarmIntent(c,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_NO_CREATE);
        if(p!=null)c.getSystemService(AlarmManager.class).cancel(p);
        c.stopService(new Intent(c,ClockService.class));
    }
    // Incoming plan is applied on the main thread, the same thread responsible for the alarm.
    static void sync(Context c,JSONObject plan) throws Exception{
        String state=plan.optString("state"), id=plan.optString("runId");
        if("stop".equals(state)){clear(c);return;}
        SharedPreferences p=c.getSharedPreferences("clock",0);
        if("completed".equals(state)){
            // The service owns completion. Never rearm an already consumed countdown.
            if(isActive(c)&&id.equals(p.getString("runId",""))){
                Intent i=new Intent(c,ClockService.class);
                if(Build.VERSION.SDK_INT>=26)c.startForegroundService(i);else c.startService(i);
            }
            return;
        }
        String mode=plan.optString("mode"),phase=plan.optString("phase");
        if(!"running".equals(state)||id.isEmpty()||id.length()>80||!mode.matches("stopwatch|countdown|pomodoro")||!phase.matches("focus|short|long"))throw new IllegalArgumentException("invalid clock plan");
        long deadline=plan.getLong("deadline"),cycle=plan.optLong("cycle",0);
        long now=SystemClock.elapsedRealtime();
        if(deadline< -315360000000L||deadline>now+360000000L||cycle<0||cycle>100000000L)throw new IllegalArgumentException("invalid deadline");
        int boot=bootCount(c);
        boolean same=id.equals(p.getString("runId",""))&&p.getInt("boot",-2)==boot;
        long saved=p.getLong("deadline",Long.MIN_VALUE);
        // JS may resume after the native service has already advanced or completed a phase.
        // Do not let the old state rewind the native deadline or re-enable a finished alarm.
        if(same&&deadline<=saved&&(!p.getBoolean("active",false)||"pomodoro".equals(mode)&&deadline<saved))return;
        if(same&&"pomodoro".equals(mode)&&deadline>saved&&saved<=now&&p.getBoolean("active",false)){
            // If WebView reaches a phase boundary first, let the service consume the old phase and alert once.
            Intent i=new Intent(c,ClockService.class);
            if(Build.VERSION.SDK_INT>=26)c.startForegroundService(i);else c.startService(i);
            return;
        }
        int focus=plan.optInt("focus",25),shortBreak=plan.optInt("short",5),longBreak=plan.optInt("long",15);
        if(focus<1||focus>120||shortBreak<1||shortBreak>120||longBreak<1||longBreak>120)throw new IllegalArgumentException("invalid duration");
        String lang=plan.optString("lang","zh-CN");
        p.edit().putString("runId",id).putString("mode",mode).putString("phase",phase)
            .putLong("cycle",cycle).putLong("deadline",deadline).putInt("boot",boot)
            .putBoolean("active",true).putString("lang",lang)
            .putInt("focus",focus).putInt("short",shortBreak).putInt("long",longBreak)
            .putBoolean("sound",plan.optBoolean("sound",true)).putBoolean("vibe",plan.optBoolean("vibe",true))
            .putBoolean("alert",plan.optBoolean("alert",true)).apply();
        Intent i=new Intent(c,ClockService.class);
        if(Build.VERSION.SDK_INT>=26)c.startForegroundService(i);else c.startService(i);
    }
    private String t(String zh,String hk,String en,String ja){
        switch(prefs.getString("lang","zh-CN")){case "zh-HK":return hk;case "en-US":return en;case "ja-JP":return ja;default:return zh;}
    }
    private String label(String mode,String phase){
        if("stopwatch".equals(mode))return t("秒表","秒錶","Stopwatch","ストップウォッチ");
        if("countdown".equals(mode))return t("倒计时","倒計時","Countdown","カウントダウン");
        if("focus".equals(phase))return t("专注","專注","Focus","集中");
        if("short".equals(phase))return t("短休息","短休息","Short break","短い休憩");
        return t("长休息","長休息","Long break","長い休憩");
    }
    private Notification.Builder builder(String title,boolean end){
        String id=end?"finish":"clock";
        if(Build.VERSION.SDK_INT>=26){
            NotificationChannel ch=new NotificationChannel(id,end?t("计时结束","計時結束","Timer finished","終了"):t("计时运行","計時運行","Running timer","タイマー実行中"),end?3:2);
            ch.setSound(null,null);ch.enableVibration(false);
            manager.createNotificationChannel(ch);
        }
        Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(this,id):new Notification.Builder(this);
        Intent target=new Intent(this,MainActivity.class).setAction(getPackageName()+".timer");
        return b.setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle("FnLog · "+title)
            .setOngoing(!end).setAutoCancel(end).setOnlyAlertOnce(true)
            .setContentIntent(PendingIntent.getActivity(this,1,target,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT));
    }
    private Notification running(String mode,String phase,long deadline){
        long delta=deadline-SystemClock.elapsedRealtime();
        Notification.Builder b=builder(label(mode,phase),false);
        if("stopwatch".equals(mode)||Build.VERSION.SDK_INT>=24){
            b.setUsesChronometer(true).setWhen(System.currentTimeMillis()+delta);
            if(!"stopwatch".equals(mode))b.setChronometerCountDown(true);
        }else{
            b.setContentText(t("正在倒计时","正在倒計時","Counting down","カウントダウン中"));
        }
        return b.build();
    }
    public int onStartCommand(Intent i,int flags,int startId){
        handler.removeCallbacksAndMessages(null);
        String mode=prefs.getString("mode","countdown"),phase=prefs.getString("phase","focus");
        long deadline=prefs.getLong("deadline",0);
        // A foreground-service alarm must promote itself even if the timer was just cancelled.
        startForeground(RUN,running(mode,phase,deadline));
        if(!isActive(this)){alarms.cancel(wake);stopForeground(true);stopSelf();return START_NOT_STICKY;}
        advance();
        return isActive(this)?START_STICKY:START_NOT_STICKY;
    }
    private void advance(){
        handler.removeCallbacksAndMessages(null);alarms.cancel(wake);
        if(!isActive(this)){stopForeground(true);stopSelf();return;}
        String mode=prefs.getString("mode","countdown"),phase=prefs.getString("phase","focus");
        long deadline=prefs.getLong("deadline",0),cycle=prefs.getLong("cycle",0),now=SystemClock.elapsedRealtime();
        ClockTimeline.Phase next=ClockTimeline.advance(mode,phase,cycle,deadline,now,
            prefs.getInt("focus",25),prefs.getInt("short",5),prefs.getInt("long",15));
        if(next.transitions>0){
            // Persist the consumed deadline before issuing a notification so duplicate alarms do not ring twice.
            prefs.edit().putString("phase",next.phase).putLong("cycle",next.cycle).putLong("deadline",next.deadline)
                .putBoolean("active",!next.done).commit();
            alert(next.done?label(mode,phase):label(mode,next.phase));
        }
        if(next.done){stopForeground(true);stopSelf();return;}
        try{manager.notify(RUN,running(mode,next.phase,next.deadline));}catch(SecurityException ignored){}
        if(!"stopwatch".equals(mode)){
            long delay=Math.max(0,next.deadline-SystemClock.elapsedRealtime());
            // Inexact wakeup is the low-power fallback; it may be delayed by Doze/OS restrictions.
            alarms.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP,next.deadline,wake);
            handler.postDelayed(this::advance,delay);
        }
    }
    private void alert(String title){
        try{
            if(prefs.getBoolean("alert",true))manager.notify(END,builder(title,true).setContentText(t("阶段结束","階段結束","Phase finished","終了")).build());
        }catch(SecurityException ignored){}
        try{
            if(prefs.getBoolean("vibe",true))getSystemService(Vibrator.class).vibrate(400);
            if(prefs.getBoolean("sound",true)){
                if(ringing!=null&&ringing.isPlaying())ringing.stop();
                ringing=RingtoneManager.getRingtone(this,RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION));
                if(ringing!=null)ringing.play();
            }
        }catch(RuntimeException ignored){}
    }
    public void onDestroy(){handler.removeCallbacksAndMessages(null);super.onDestroy();}
}
