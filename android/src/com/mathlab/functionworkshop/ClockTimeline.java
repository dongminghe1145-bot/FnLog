package com.mathlab.functionworkshop;

/** Pure phase/deadline logic. Deadlines always use elapsedRealtime, never wall-clock time. */
final class ClockTimeline {
    static final class Phase {
        final String phase;
        final long cycle, deadline, transitions;
        final boolean done;
        Phase(String phase,long cycle,long deadline,long transitions,boolean done){
            this.phase=phase;this.cycle=cycle;this.deadline=deadline;this.transitions=transitions;this.done=done;
        }
    }
    static long duration(String phase,int focus,int shortBreak,int longBreak) {
        return 60000L*("short".equals(phase)?shortBreak:"long".equals(phase)?longBreak:focus);
    }
    static Phase advance(String mode,String phase,long cycle,long deadline,long now,int focus,int shortBreak,int longBreak){
        if("stopwatch".equals(mode)||deadline>now)return new Phase(phase,cycle,deadline,0,false);
        if(!"pomodoro".equals(mode))return new Phase(phase,cycle,deadline,1,true);
        long trans=0;
        // Jump complete cycles only at a cycle boundary; the next phase is computed from the old deadline.
        while(deadline<=now){
            if("focus".equals(phase)&&cycle%4==0){
                long four=60000L*(4L*focus+3L*shortBreak+longBreak);
                long groups=(now-deadline)/four;
                if(groups>0){deadline+=groups*four;cycle+=groups*4;trans+=groups*8;}
            }
            if("focus".equals(phase)){cycle++;phase=cycle%4==0?"long":"short";}
            else phase="focus";
            deadline+=duration(phase,focus,shortBreak,longBreak);
            trans++;
        }
        return new Phase(phase,cycle,deadline,trans,false);
    }
}
