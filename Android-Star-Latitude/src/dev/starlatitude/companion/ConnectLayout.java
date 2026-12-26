// SPDX-License-Identifier: LicenseRef-MITNC-1.0
package dev.starlatitude.companion;

/** Independent of Android APIs so phone, unfolded and short landscape sizes
 *  are checked by the same code as the receiver. Sizes are in physical pixels. */
final class ConnectLayout {
    final int inset, gap, width, intro, form;
    final boolean wide, stackedTabs;
    ConnectLayout(int safeWidth,float density,float fontScale){
        int available=Math.max(1,safeWidth);
        wide=available>=Math.round(640*density);
        inset=Math.min(Math.round((wide?24:available<Math.round(365*density)?12:18)*density),available/12);
        gap=Math.round((wide?24:14)*density);
        width=Math.min(available-2*inset,Math.round((wide?1016:472)*density));
        form=wide?Math.round((width-gap)*.55f):width;
        intro=wide?width-form-gap:width;
        stackedTabs=form<Math.round(density*(245+96*Math.max(0,fontScale-1)));
    }
}
