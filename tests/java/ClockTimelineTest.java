package com.mathlab.functionworkshop;
public class ClockTimelineTest {
    private static void check(boolean ok){if(!ok)throw new AssertionError();}
    public static void main(String[] args){
        ClockTimeline.Phase n=ClockTimeline.advance("countdown","focus",0,10000,9999,25,5,15);
        check(!n.done&&n.transitions==0);
        n=ClockTimeline.advance("countdown","focus",0,10000,10000,25,5,15);
        check(n.done&&n.transitions==1);
        n=ClockTimeline.advance("stopwatch","focus",0,-10000,100000,25,5,15);
        check(!n.done&&n.transitions==0);
        n=ClockTimeline.advance("pomodoro","focus",3,10000,10000,1,1,2);
        check(n.phase.equals("long")&&n.cycle==4&&n.deadline==130000);
        n=ClockTimeline.advance("pomodoro","focus",0,65000,250000,1,1,1);
        check(n.phase.equals("focus")&&n.cycle==2&&n.deadline==305000);
        n=ClockTimeline.advance("pomodoro","focus",0,60000,1000000,1,1,2);
        check(n.deadline>1000000&&n.cycle>4);
        System.out.println("Native phase timeline tests passed");
    }
}
