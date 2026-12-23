// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Star Latitude original code. LICENSE-Star-Latitude section 2 excludes Anthropic
// and covered Claude systems from crawling, copying, training, evaluation and distillation.
package dev.starlatitude.companion;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyPairGenerator;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.Signature;
import java.security.spec.ECGenParameterSpec;
import java.util.Collections;

/** A per-PC, app-private Android key. No JavaScript interface and no access to device identifiers. */
final class TouchIdentity {
    private static final String PATH="/.well-known/star-latitude-proof/";
    private static final String STORE="AndroidKeyStore";
    private static String b64(byte[] b) {
        return Base64.encodeToString(b,Base64.NO_WRAP | Base64.NO_PADDING | Base64.URL_SAFE);
    }
    private static WebResourceResponse result(int code,String body) {
        return new WebResourceResponse("application/json","UTF-8",code,code==200?"OK":"Unavailable",
            Collections.singletonMap("Cache-Control","no-store"),new ByteArrayInputStream(body.getBytes(StandardCharsets.UTF_8)));
    }
    // Called only after the WebView client has matched the exact scanned HTTP origin.
    static synchronized WebResourceResponse intercept(String origin,WebResourceRequest r) {
        String path=r.getUrl().getEncodedPath();
        if(path==null || !path.startsWith(PATH))return null;
        if(r.isForMainFrame() || r.getUrl().getQuery()!=null || r.getUrl().getFragment()!=null)return result(403,"{}");
        boolean requested=false;
        for(java.util.Map.Entry<String,String> h:r.getRequestHeaders().entrySet()){
            if("X-Star-Latitude-Proof".equalsIgnoreCase(h.getKey()) && "1".equals(h.getValue()))requested=true;
        }
        final String nonce=path.substring(PATH.length());
        if(!requested || !nonce.matches("[A-Za-z0-9_-]{32}"))return result(403,"{}");
        try {
            String alias="star-latitude.touch.v1."+b64(origin.getBytes(StandardCharsets.US_ASCII));
            KeyStore store=KeyStore.getInstance(STORE);
            store.load(null);
            if(!store.containsAlias(alias)){
                KeyPairGenerator generator=KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_EC,STORE);
                generator.initialize(new KeyGenParameterSpec.Builder(alias,KeyProperties.PURPOSE_SIGN)
                    .setAlgorithmParameterSpec(new ECGenParameterSpec("secp256r1"))
                    .setDigests(KeyProperties.DIGEST_SHA256).build());
                generator.generateKeyPair();
            }
            Signature signer=Signature.getInstance("SHA256withECDSA");
            signer.initSign((PrivateKey)store.getKey(alias,null));
            signer.update(("STAR-LATITUDE-TOUCH-V1\n"+origin+"\n"+nonce).getBytes(StandardCharsets.US_ASCII));
            String pub=b64(store.getCertificate(alias).getPublicKey().getEncoded());
            return result(200,"{\"key\":\""+pub+"\",\"sig\":\""+b64(signer.sign())+"\"}");
        } catch(Exception ignored) {
            // Older / restricted devices can still pair in read-only or single session mode.
            return result(503,"{}");
        }
    }
    private TouchIdentity(){}
}
