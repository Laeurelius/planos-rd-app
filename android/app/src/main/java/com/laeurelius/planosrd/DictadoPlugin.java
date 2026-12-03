package com.laeurelius.planosrd;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.speech.RecognizerIntent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;

/**
 * Dictado por voz en el APK: abre el reconocimiento de voz de Google (el visor del APK no trae
 * el de Chrome) y devuelve lo que se ha dicho. El micrófono lo pide la propia app de Google.
 */
@CapacitorPlugin(name = "Dictado")
public class DictadoPlugin extends Plugin {

    @PluginMethod
    public void escuchar(PluginCall call) {
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "es-ES");
        intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "Habla ahora");
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        try {
            startActivityForResult(call, intent, "alOir");
        } catch (ActivityNotFoundException e) {
            call.reject("Este móvil no tiene el reconocimiento de voz de Google");
        }
    }

    @ActivityCallback
    private void alOir(PluginCall call, ActivityResult resultado) {
        if (call == null) return;
        Intent datos = resultado.getData();
        if (resultado.getResultCode() != Activity.RESULT_OK || datos == null) {
            call.reject("cancelado");
            return;
        }
        ArrayList<String> frases = datos.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        JSObject respuesta = new JSObject();
        respuesta.put("texto", frases == null || frases.isEmpty() ? "" : frases.get(0));
        call.resolve(respuesta);
    }
}
