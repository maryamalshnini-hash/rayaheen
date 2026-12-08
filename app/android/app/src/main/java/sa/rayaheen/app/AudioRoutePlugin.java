package sa.rayaheen.app;

import android.content.Context;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * توجيه صوت اللقاء: مكبر الصوت أو سماعة الأذن (كالمكالمة الهاتفية).
 * متصفحات الجوال لا تتيح هذا، فيُنفَّذ هنا في تطبيق أندرويد.
 */
@CapacitorPlugin(name = "AudioRoute")
public class AudioRoutePlugin extends Plugin {

    private AudioManager am() {
        return (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
    }

    /** route: "speaker" أو "earpiece" */
    @PluginMethod
    public void setRoute(PluginCall call) {
        String route = call.getString("route", "speaker");
        boolean speaker = !"earpiece".equals(route);
        AudioManager a = am();
        boolean ok = true;
        String active = route;
        try {
            if (a.getMode() != AudioManager.MODE_IN_COMMUNICATION) a.setMode(AudioManager.MODE_IN_COMMUNICATION);
            if (Build.VERSION.SDK_INT >= 31) {
                AudioDeviceInfo target = null;
                for (AudioDeviceInfo d : a.getAvailableCommunicationDevices()) {
                    int t = d.getType();
                    if (speaker && t == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) { target = d; break; }
                    if (!speaker && t == AudioDeviceInfo.TYPE_BUILTIN_EARPIECE) { target = d; break; }
                }
                if (target != null) {
                    AudioDeviceInfo cur = a.getCommunicationDevice();
                    if (cur == null || cur.getId() != target.getId()) ok = a.setCommunicationDevice(target);
                } else {
                    a.setSpeakerphoneOn(speaker);
                }
            } else {
                if (a.isSpeakerphoneOn() != speaker) a.setSpeakerphoneOn(speaker);
            }
        } catch (Exception e) {
            call.reject("audio route: " + e.getMessage());
            return;
        }
        JSObject r = new JSObject();
        r.put("route", active);
        r.put("ok", ok);
        r.put("headset", hasHeadset(a));
        call.resolve(r);
    }

    /** إعادة الصوت إلى وضعه الطبيعي عند الخروج من اللقاء */
    @PluginMethod
    public void reset(PluginCall call) {
        AudioManager a = am();
        try {
            if (Build.VERSION.SDK_INT >= 31) a.clearCommunicationDevice();
            a.setSpeakerphoneOn(false);
            a.setMode(AudioManager.MODE_NORMAL);
        } catch (Exception ignored) { }
        call.resolve();
    }

    @PluginMethod
    public void get(PluginCall call) {
        AudioManager a = am();
        JSObject r = new JSObject();
        boolean speaker;
        if (Build.VERSION.SDK_INT >= 31) {
            AudioDeviceInfo cur = a.getCommunicationDevice();
            speaker = cur == null || cur.getType() == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER;
        } else {
            speaker = a.isSpeakerphoneOn();
        }
        r.put("route", speaker ? "speaker" : "earpiece");
        r.put("headset", hasHeadset(a));
        call.resolve(r);
    }

    private boolean hasHeadset(AudioManager a) {
        if (Build.VERSION.SDK_INT < 23) return false;
        try {
            for (AudioDeviceInfo d : a.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
                int t = d.getType();
                if (t == AudioDeviceInfo.TYPE_WIRED_HEADSET || t == AudioDeviceInfo.TYPE_WIRED_HEADPHONES
                        || t == AudioDeviceInfo.TYPE_BLUETOOTH_SCO || t == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP
                        || t == AudioDeviceInfo.TYPE_USB_HEADSET) return true;
            }
        } catch (Exception ignored) { }
        return false;
    }
}
