// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// One app-side decision. This class cannot grant Android RECORD_AUDIO,
// establish a network connection, or activate the capture worker.
package dev.starlatitude.companion;

final class MicConsent {
    static final int UNDECIDED=-1, OFF=0, ONCE=1, ALWAYS=2;
    private int scope;
    private int pending=UNDECIDED;

    MicConsent(int saved,boolean declinedBefore){
        // beta.11 stored an unscoped yes/no. Carry denials forward. A yes
        // must not silently become permission to use all future pairings.
        scope=saved==ALWAYS?ALWAYS:saved==OFF||declinedBefore?OFF:UNDECIDED;
    }
    int scope(){return scope;}
    int saved(){return scope==ALWAYS?ALWAYS:scope==UNDECIDED?UNDECIDED:OFF;}
    boolean pending(){return pending!=UNDECIDED;}
    boolean first(boolean desktop,boolean trusted){
        return trusted&&!desktop&&!pending()&&scope==UNDECIDED;
    }
    boolean allowed(boolean desktop,boolean systemGranted){
        return !desktop&&systemGranted&&!pending()&&(scope==ONCE||scope==ALWAYS);
    }
    boolean request(int wanted,boolean desktop){
        if(desktop||pending()||(wanted!=ONCE&&wanted!=ALWAYS))return false;
        pending=wanted;
        return true;
    }
    boolean finish(boolean granted,boolean desktop){
        if(!pending())return false;
        scope=!desktop&&granted?pending:OFF;
        pending=UNDECIDED;
        return true;
    }
    void cancel(){pending=UNDECIDED;scope=OFF;}
    void disconnect(){
        pending=UNDECIDED;
        if(scope==ONCE)scope=OFF;
    }
}
